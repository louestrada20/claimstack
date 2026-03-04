import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { BountyClaimStatus, TicketStatus } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import {
  createActiveBountyClaim,
  createMockHunterProfile,
  createMockTicket,
  createMockUser,
  createSubmittedBountyClaim,
} from '@/test/factories'
import { createCancelClaimFormData, mockAuthContext } from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { cancelClaim } from '../cancel-claim'

// Additional mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))

describe('cancelClaim', () => {
  const baseUser = createMockUser()
  const hunterProfile = createMockHunterProfile(baseUser.id)
  const authContext = mockAuthContext({
    user: { ...baseUser, hunterProfile: { id: hunterProfile.id } },
    activeOrganization: undefined,
  })
  const mockUser = authContext.user

  const orgId = 'org-id'
  const ticketOwnerId = 'ticket-owner-id'
  const mockTicket = createMockTicket(ticketOwnerId, orgId, {
    status: 'IN_PROGRESS' as TicketStatus,
  })
  const mockClaim = createActiveBountyClaim(mockTicket.id, hunterProfile.id)

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: {
        ...mockTicket,
        bountyClaims: [], // No other active claims
      },
    } as any)
    asMockObject(prisma.bountyClaim).update.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.CANCELLED,
    })
    asMockObject(prisma.ticket).update.mockResolvedValue({
      ...mockTicket,
      status: TicketStatus.OPEN,
    })
  })

  it('should successfully cancel an active claim', async () => {
    const formData = createCancelClaimFormData(mockClaim.id)
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('cancelled successfully')

    expect(prisma.bountyClaim.update).toHaveBeenCalledWith({
      where: { id: mockClaim.id },
      data: { status: BountyClaimStatus.CANCELLED },
    })
  })

  it('should cancel a submitted claim', async () => {
    const submittedClaim = createSubmittedBountyClaim(mockTicket.id, hunterProfile.id)
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...submittedClaim,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: {
        ...mockTicket,
        bountyClaims: [],
      },
    } as any)

    const formData = createCancelClaimFormData(submittedClaim.id)
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
  })

  it('should revert ticket to OPEN when no other active claims', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: {
        ...mockTicket,
        status: 'IN_PROGRESS',
        bountyClaims: [], // No other active claims
      },
    } as any)

    const formData = createCancelClaimFormData(mockClaim.id)
    await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(prisma.ticket.update).toHaveBeenCalledWith({
      where: { id: mockClaim.ticketId },
      data: { status: 'OPEN' },
    })
  })

  it('should not revert ticket status when other active claims exist', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: {
        ...mockTicket,
        status: 'IN_PROGRESS',
        bountyClaims: [{ id: 'other-claim', status: BountyClaimStatus.ACTIVE }],
      },
    } as any)

    const formData = createCancelClaimFormData(mockClaim.id)
    await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(prisma.ticket.update).not.toHaveBeenCalled()
  })

  it('should return error when claim not found', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(null)

    const formData = createCancelClaimFormData('non-existent-claim')
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Claim not found')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when user does not own the claim', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, userId: 'other-user-id' },
      ticket: {
        ...mockTicket,
        bountyClaims: [],
      },
    } as any)

    const formData = createCancelClaimFormData(mockClaim.id)
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('only cancel your own claims')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when claim is already approved', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.APPROVED,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: {
        ...mockTicket,
        bountyClaims: [],
      },
    } as any)

    const formData = createCancelClaimFormData(mockClaim.id)
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('cannot be cancelled')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when claim is already rejected', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.REJECTED,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: {
        ...mockTicket,
        bountyClaims: [],
      },
    } as any)

    const formData = createCancelClaimFormData(mockClaim.id)
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('cannot be cancelled')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when claim is already cancelled', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.CANCELLED,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: {
        ...mockTicket,
        bountyClaims: [],
      },
    } as any)

    const formData = createCancelClaimFormData(mockClaim.id)
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('cannot be cancelled')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should validate required claimId', async () => {
    const formData = createCancelClaimFormData('')
    const result = await cancelClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })
})
