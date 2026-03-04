import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { createPayout } from '@/features/bounty-claim/service/create-payout'
import { BountyClaimStatus, PayoutStatus } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import {
  createMockHunterProfile,
  createMockTicket,
  createMockUser,
  createSubmittedBountyClaim,
} from '@/test/factories'
import {
  createApproveClaimFormData,
  createMockActiveOrganization,
  mockAuthContext,
} from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { approveClaim } from '../approve-claim'

// Additional mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))
vi.mock('@/features/bounty-claim/service/create-payout', () => ({
  createPayout: vi.fn(),
}))
vi.mock('@/lib/inngest', () => ({
  inngest: { send: vi.fn().mockResolvedValue({ ids: ['event-1'] }) },
}))

describe('approveClaim', () => {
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
  const mockTicket = createMockTicket(mockUser.id, mockActiveOrg.id)
  const mockClaim = createSubmittedBountyClaim(mockTicket.id, hunterProfile.id)

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: mockTicket,
    } as any)
    ;(prisma.$transaction as any).mockImplementation(async (fn: (p: typeof prisma) => Promise<any>) => {
      return fn(prisma)
    })
    asMockObject(prisma.bountyClaim).update.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.APPROVED,
    })
    asMockObject(prisma.bountyClaim).updateMany.mockResolvedValue({ count: 0 })
    asMockObject(prisma.ticket).update.mockResolvedValue(mockTicket)
    asMockObject(prisma.hunterProfile).update.mockResolvedValue(hunterProfile)
    asMock(createPayout).mockResolvedValue({
      success: true,
      status: PayoutStatus.PROCESSING,
      payoutId: 'payout-123',
    })
  })

  it('should successfully approve a submitted claim', async () => {
    const formData = createApproveClaimFormData(mockClaim.id)
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('approved successfully')

    expect(prisma.$transaction).toHaveBeenCalled()
    expect(createPayout).toHaveBeenCalledWith({
      claimId: mockClaim.id,
      amountCents: mockTicket.bounty,
      hunterProfileId: hunterProfile.id,
      ticketTitle: mockTicket.title,
      hunterDisplayName: hunterProfile.displayName,
    })
  })

  it('should return error when claim not found', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(null)

    const formData = createApproveClaimFormData('non-existent-claim')
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Claim not found')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should return error when ticket belongs to different organization', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: { ...mockTicket, organizationId: 'other-org-id' },
    } as any)

    const formData = createApproveClaimFormData(mockClaim.id)
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('Not authorized')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should return error when claim is not in SUBMITTED status', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.ACTIVE,
      hunterProfile: { ...hunterProfile, user: hunterUser },
      ticket: mockTicket,
    } as any)

    const formData = createApproveClaimFormData(mockClaim.id)
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('Only submitted claims')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should include payout status message for processing payout', async () => {
    asMock(createPayout).mockResolvedValue({
      success: true,
      status: PayoutStatus.PROCESSING,
      payoutId: 'payout-123',
    })

    const formData = createApproveClaimFormData(mockClaim.id)
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('Payout initiated')
  })

  it('should include message when hunter needs to complete payment setup', async () => {
    asMock(createPayout).mockResolvedValue({
      success: false,
      status: PayoutStatus.AWAITING_SETUP,
      payoutId: 'payout-123',
    })

    const formData = createApproveClaimFormData(mockClaim.id)
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('payment setup')
  })

  it('should include warning when payout fails', async () => {
    asMock(createPayout).mockResolvedValue({
      success: false,
      status: PayoutStatus.FAILED,
      payoutId: 'payout-123',
      error: 'Insufficient funds',
    })

    const formData = createApproveClaimFormData(mockClaim.id)
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('failed')
    expect(result.message).toContain('retried later')
  })

  it('should validate required claimId', async () => {
    const formData = createApproveClaimFormData('')
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })

  it('should validate review message length', async () => {
    const formData = createApproveClaimFormData(mockClaim.id, {
      reviewMessage: 'a'.repeat(1001), // More than 1000 chars
    })
    const result = await approveClaim(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.$transaction).not.toHaveBeenCalled()
  })
})
