import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { BountyClaimStatus } from '@/generated/prisma/client'
import { prisma } from '@/lib/prisma'
import {
  createActiveBountyClaim,
  createMockHunterProfile,
  createMockTicket,
  createMockUser,
} from '@/test/factories'
import { createSubmitSolutionFormData, mockAuthContext } from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { submitSolution } from '../submit-solution'

// Additional mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))
vi.mock('@/lib/inngest', () => ({
  inngest: { send: vi.fn().mockResolvedValue({ ids: ['event-1'] }) },
}))

describe('submitSolution', () => {
  const baseUser = createMockUser()
  const hunterProfile = createMockHunterProfile(baseUser.id)
  const authContext = mockAuthContext({
    user: { ...baseUser, hunterProfile: { id: hunterProfile.id } },
    activeOrganization: undefined,
  })
  const mockUser = authContext.user

  const orgId = 'org-id'
  const ticketOwnerId = 'ticket-owner-id'
  const mockTicket = createMockTicket(ticketOwnerId, orgId)
  const mockClaim = createActiveBountyClaim(mockTicket.id, hunterProfile.id)

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: mockTicket,
    } as any)
    asMockObject(prisma.bountyClaim).update.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.SUBMITTED,
    })
  })

  it('should successfully submit a solution', async () => {
    const formData = createSubmitSolutionFormData(mockClaim.id)
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toContain('submitted successfully')

    expect(prisma.bountyClaim.update).toHaveBeenCalledWith({
      where: { id: mockClaim.id },
      data: expect.objectContaining({
        status: BountyClaimStatus.SUBMITTED,
        solutionMessage: expect.any(String),
        submittedAt: expect.any(Date),
      }),
    })
  })

  it('should submit solution without URL', async () => {
    const formData = createSubmitSolutionFormData(mockClaim.id, {
      solutionUrl: '',
    })
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(prisma.bountyClaim.update).toHaveBeenCalledWith({
      where: { id: mockClaim.id },
      data: expect.objectContaining({
        solutionUrl: null,
      }),
    })
  })

  it('should return error when claim not found', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue(null)

    const formData = createSubmitSolutionFormData('non-existent-claim')
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Claim not found')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when user does not own the claim', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      hunterProfile: { ...hunterProfile, userId: 'other-user-id' },
      ticket: mockTicket,
    } as any)

    const formData = createSubmitSolutionFormData(mockClaim.id)
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('only submit solutions for your own claims')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when claim is not in ACTIVE status', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.PENDING,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: mockTicket,
    } as any)

    const formData = createSubmitSolutionFormData(mockClaim.id)
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('pending approval')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when claim already submitted', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.SUBMITTED,
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: mockTicket,
    } as any)

    const formData = createSubmitSolutionFormData(mockClaim.id)
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('already submitted')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should return error when claim deadline has passed', async () => {
    asMockObject(prisma.bountyClaim).findUnique.mockResolvedValue({
      ...mockClaim,
      claimDeadline: new Date(Date.now() - 1000), // 1 second ago
      hunterProfile: { ...hunterProfile, userId: mockUser.id },
      ticket: mockTicket,
    } as any)
    // Mock the expired update
    asMockObject(prisma.bountyClaim).update.mockResolvedValue({
      ...mockClaim,
      status: BountyClaimStatus.EXPIRED,
    })

    const formData = createSubmitSolutionFormData(mockClaim.id)
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toContain('expired')
  })

  it('should validate solution message length', async () => {
    const formData = createSubmitSolutionFormData(mockClaim.id, {
      solutionMessage: 'short', // Less than 10 chars
    })
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.fieldErrors?.solutionMessage).toBeDefined()
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should validate solution URL format', async () => {
    const formData = createSubmitSolutionFormData(mockClaim.id, {
      solutionUrl: 'not-a-valid-url',
    })
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.fieldErrors?.solutionUrl).toBeDefined()
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })

  it('should validate required claimId', async () => {
    const formData = createSubmitSolutionFormData('')
    const result = await submitSolution(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(prisma.bountyClaim.update).not.toHaveBeenCalled()
  })
})
