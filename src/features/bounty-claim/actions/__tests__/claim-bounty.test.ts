import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { BountyClaimStatus } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import {
  createMockBountyClaim,
  createMockHunterProfile,
  createMockTicket,
  createMockUser,
} from '@/test/factories'
import { createClaimBountyFormData, mockAuthContext } from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { claimBounty } from '../claim-bounty'

// Additional mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))
vi.mock('@/lib/inngest', () => ({
  inngest: { send: vi.fn().mockResolvedValue({ ids: ['event-1'] }) },
}))

describe('claimBounty', () => {
  const baseUser = createMockUser()
  const hunterProfile = createMockHunterProfile(baseUser.id)
  const authContext = mockAuthContext({
    user: { ...baseUser, hunterProfile: { id: hunterProfile.id } },
    activeOrganization: undefined,
  })
  const mockUser = authContext.user

  // Different organization's ticket
  const orgId = 'other-org-id'
  const ticketOwnerId = 'ticket-owner-id'
  const mockTicket = createMockTicket(ticketOwnerId, orgId, {
    isPublic: true,
    status: 'OPEN',
  })

  beforeEach(() => {
    vi.clearAllMocks()
    // Default successful mocks
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.hunterProfile).findUnique.mockResolvedValue(hunterProfile)
    asMockObject(prisma.ticket).findUnique.mockResolvedValue({
      ...mockTicket,
      organization: { id: orgId },
      bountyClaims: [],
    } as any)
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(null)
    asMockObject(prisma.membership).findUnique.mockResolvedValue(null) // User not in org (canUserClaimBounty check)
    asMockObject(prisma.bountyClaim).create.mockResolvedValue(
      createMockBountyClaim(mockTicket.id, hunterProfile.id, {
        status: BountyClaimStatus.ACTIVE,
      })
    )
    asMockObject(prisma.ticket).update.mockResolvedValue(mockTicket)
  })

  it('should successfully claim a bounty', async () => {
    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('Bounty claimed successfully')

    // Verify hunter profile was checked
    expect(prisma.hunterProfile.findUnique).toHaveBeenCalledWith({
      where: { userId: mockUser.id },
    })

    // Verify ticket was checked
    expect(prisma.ticket.findUnique).toHaveBeenCalledWith({
      where: { id: mockTicket.id },
      include: expect.any(Object),
    })

    // Verify claim was created
    expect(prisma.bountyClaim.create).toHaveBeenCalled()
  })

  it('should return error when user has no hunter profile', async () => {
    asMockObject(prisma.hunterProfile).findUnique.mockResolvedValue(null)

    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('hunter profile')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })

  it('should return error when hunter is not available', async () => {
    asMockObject(prisma.hunterProfile).findUnique.mockResolvedValue({
      ...hunterProfile,
      isAvailable: false,
    })

    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('available')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })

  it('should return error when ticket not found', async () => {
    asMockObject(prisma.ticket).findUnique.mockResolvedValue(null)

    const formData = createClaimBountyFormData('non-existent-ticket')
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Ticket not found')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })

  it('should return error when ticket is not public', async () => {
    asMockObject(prisma.ticket).findUnique.mockResolvedValue({
      ...mockTicket,
      isPublic: false,
      organization: { id: orgId },
      bountyClaims: [],
    } as any)

    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('not available')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })

  it('should return error when ticket is not OPEN', async () => {
    asMockObject(prisma.ticket).findUnique.mockResolvedValue({
      ...mockTicket,
      status: 'IN_PROGRESS',
      organization: { id: orgId },
      bountyClaims: [],
    } as any)

    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('no longer open')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })

  it('should return error when user already has active claim', async () => {
    const existingClaim = createMockBountyClaim(mockTicket.id, hunterProfile.id, {
      status: BountyClaimStatus.ACTIVE,
    })
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(existingClaim)

    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('already')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })

  it('should allow re-claiming after cancelled claim', async () => {
    const cancelledClaim = createMockBountyClaim(mockTicket.id, hunterProfile.id, {
      status: BountyClaimStatus.CANCELLED,
    })
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(cancelledClaim)
    asMockObject(prisma.bountyClaim).update.mockResolvedValue({
      ...cancelledClaim,
      status: BountyClaimStatus.ACTIVE,
    })

    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    // Should update existing claim, not create new one
    expect(prisma.bountyClaim.update).toHaveBeenCalled()
  })

  it('should return error when claiming own organization ticket', async () => {
    // User is a member of the ticket's organization
    asMockObject(prisma.membership).findUnique.mockResolvedValue({
      userId: mockUser.id,
      organizationId: orgId,
      joinedAt: new Date(),
      isActive: true,
      membershipRole: 'MEMBER',
      canDeleteTicket: true,
      canUpdateTicket: true,
      canResolveTickets: true,
    })

    const formData = createClaimBountyFormData(mockTicket.id)
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('own organization')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })

  it('should validate required ticketId', async () => {
    const formData = createClaimBountyFormData('')
    const result = await claimBounty(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.bountyClaim.create).not.toHaveBeenCalled()
  })
})
