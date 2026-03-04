import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { BountyClaimStatus, TicketStatus } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import {
  createMockHunterProfile,
  createMockTicket,
  createMockUser,
  createSubmittedBountyClaim,
} from '@/test/factories'
import {
  createMockActiveOrganization,
  createRejectClaimFormData,
  mockAuthContext,
} from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { rejectClaim } from '../reject-claim'

// Additional mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))
vi.mock('@/lib/inngest', () => ({
  inngest: { send: vi.fn().mockResolvedValue({ ids: ['event-1'] }) },
}))

describe('rejectClaim', () => {
  const baseUser = createMockUser()
  const mockActiveOrg = createMockActiveOrganization(baseUser.id, {
    id: 'org-1',
  })
  const authContext = mockAuthContext({
    user: baseUser,
    activeOrganization: mockActiveOrg,
  })
  const mockUser = authContext.user

  const hunterUser = createMockUser({ id: 'hunter-user-id' })
  const hunterProfile = createMockHunterProfile(hunterUser.id)
  const mockTicket = createMockTicket(mockUser.id, mockActiveOrg.id, {
    status: 'IN_PROGRESS' as TicketStatus,
  })
  const mockClaim = createSubmittedBountyClaim(mockTicket.id, hunterProfile.id)

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: {
        ...mockTicket,
        bountyClaims: [], // No other active claims
      },
    } as any)
    ;(prisma.$transaction as any).mockImplementation(async (fn: (p: typeof prisma) => Promise<any>) => fn(prisma))
    asMockObject(prisma.bountyClaim).update.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.REJECTED,
    })
    asMockObject(prisma.ticket).update.mockResolvedValue({
      ...mockTicket,
      status: TicketStatus.OPEN,
    })
  })

  it('should successfully reject a submitted claim', async () => {
    const formData = createRejectClaimFormData(mockClaim.id)
    const result = await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('rejected')

    expect(prisma.$transaction).toHaveBeenCalled()
  })

  it('should revert ticket to OPEN when no other active claims', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: {
        ...mockTicket,
        bountyClaims: [], // No other active claims
      },
    } as any)

    const formData = createRejectClaimFormData(mockClaim.id)
    await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(prisma.ticket.update).toHaveBeenCalledWith({
      where: { id: mockClaim.ticketId },
      data: { status: TicketStatus.OPEN },
    })
  })

  it('should not revert ticket status when other active claims exist', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: {
        ...mockTicket,
        bountyClaims: [{ id: 'other-claim', status: BountyClaimStatus.ACTIVE }],
      },
    } as any)

    const formData = createRejectClaimFormData(mockClaim.id)
    await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(prisma.ticket.update).not.toHaveBeenCalled()
  })

  it('should return error when claim not found', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(null)

    const formData = createRejectClaimFormData('non-existent-claim')
    const result = await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Claim not found')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should return error when ticket belongs to different organization', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: {
        ...mockTicket,
        organizationId: 'other-org-id',
        bountyClaims: [],
      },
    } as any)

    const formData = createRejectClaimFormData(mockClaim.id)
    const result = await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('Not authorized')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should return error when claim is not in SUBMITTED status', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.ACTIVE,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: {
        ...mockTicket,
        bountyClaims: [],
      },
    } as any)

    const formData = createRejectClaimFormData(mockClaim.id)
    const result = await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('Only submitted claims')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should validate required claimId', async () => {
    const formData = createRejectClaimFormData('')
    const result = await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should validate required review message', async () => {
    const formData = createRejectClaimFormData(mockClaim.id, {
      reviewMessage: '', // Empty message
    })
    const result = await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should validate review message length', async () => {
    const formData = createRejectClaimFormData(mockClaim.id, {
      reviewMessage: 'a'.repeat(1001), // More than 1000 chars
    })
    const result = await rejectClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})
