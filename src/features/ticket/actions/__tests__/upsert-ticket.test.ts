import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { beforeEach,describe, expect, it, vi } from 'vitest'
import { setCookieByKey } from '@/actions/cookies'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getPermissions, Permissions } from '@/features/auth/permissions'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { prisma } from '@/lib/prisma'
import { ticketPath, ticketsPath } from '@/paths'
import {
  createMockTicket,
  createMockUser} from '@/test/factories'
import { createMockActiveOrganization,createTicketFormData, mockAuthContext } from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { toCent } from '@/utils/currency'
import { upsertTicket } from '../upsert-ticket'

// Additional mocks not in setup.ts
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn()
}))
vi.mock('@/features/auth/permissions', () => ({
  getPermissions: vi.fn()
}))
vi.mock('@/actions/cookies', () => ({
  setCookieByKey: vi.fn()
}))

// Helper to create mock permissions
const createMockPermissions = (overrides: Partial<Permissions> = {}): Permissions => ({
  isAdmin: false,
  isMember: true,
  isOrgCreator: false,
  isResourceOwner: true,
  canCreateTicket: true,
  canUpdateTicket: true,
  canDeleteTicket: true,
  canResolveTicket: true,
  canApprovePublic: false,
  canApproveBounty: false,
  canDeleteComment: false,
  canDeleteAttachment: false,
  canManageMembers: false,
  canManageSubscription: false,
  canDeleteOrganization: false,
  canClaimBounty: false,
  ...overrides,
})

describe('upsertTicket', () => {
  const baseUser = createMockUser()
  const mockActiveOrg = createMockActiveOrganization(baseUser.id)
  const mockTicket = createMockTicket(baseUser.id, mockActiveOrg.id)
  const authContext = mockAuthContext({ user: baseUser, activeOrganization: mockActiveOrg })
  // User with hunterProfile included (as returned by getAuthOrRedirect)
  const mockUser = authContext.user

  beforeEach(() => {
    vi.clearAllMocks()
    // Default successful mocks
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMock(getPermissions).mockResolvedValue(createMockPermissions({
      isResourceOwner: true,
      canUpdateTicket: true,
    }))
    asMockObject(prisma.ticket).findUnique.mockResolvedValue(mockTicket)
    asMockObject(prisma.ticket).upsert.mockResolvedValue(mockTicket)
  })

  describe('create ticket', () => {
    it('should successfully create a new ticket', async () => {
      const formData = createTicketFormData({
        title: 'New Ticket',
        content: 'New ticket content',
        deadline: '2025-12-31',
        bounty: '150.00'
      })

      const result = await upsertTicket(undefined, EMPTY_ACTION_STATE, formData)

      // Verify auth check
      expect(getAuthOrRedirect).toHaveBeenCalled()

      // Verify ticket creation
      expect(prisma.ticket.upsert).toHaveBeenCalledWith({
        where: { id: '' },
        update: expect.objectContaining({
          title: 'New Ticket',
          content: 'New ticket content',
          deadline: '2025-12-31',
          bounty: toCent(150), // Should be converted to cents
          userId: mockUser.id,
        }),
        create: expect.objectContaining({
          title: 'New Ticket',
          content: 'New ticket content',
          deadline: '2025-12-31',
          bounty: toCent(150),
          userId: mockUser.id,
          organizationId: mockActiveOrg.id,
        })
      })

      // Verify path revalidation
      expect(revalidatePath).toHaveBeenCalledWith(ticketsPath())

      // Verify success response
      expect(result.status).toBe('SUCCESS')
      expect(result.message).toBe('Ticket created')
    })

    it('should validate required fields', async () => {
      const invalidFormData = createTicketFormData({
        title: '', // Empty title
        content: 'Content',
        deadline: '2025-12-31',
        bounty: '100'
      })

      const result = await upsertTicket(undefined, EMPTY_ACTION_STATE, invalidFormData)

      expect(result.status).toBe('ERROR')
      expect(result.fieldErrors?.title).toBeDefined()
      expect(prisma.ticket.upsert).not.toHaveBeenCalled()
    })

    it('should validate deadline format', async () => {
      const invalidFormData = createTicketFormData({
        deadline: 'invalid-date'
      })

      const result = await upsertTicket(undefined, EMPTY_ACTION_STATE, invalidFormData)

      expect(result.status).toBe('ERROR')
      expect(result.fieldErrors?.deadline).toBeDefined()
      expect(prisma.ticket.upsert).not.toHaveBeenCalled()
    })

    it('should validate bounty is positive', async () => {
      const invalidFormData = createTicketFormData({
        bounty: '-50'
      })

      const result = await upsertTicket(undefined, EMPTY_ACTION_STATE, invalidFormData)

      expect(result.status).toBe('ERROR')
      expect(result.fieldErrors?.bounty).toBeDefined()
      expect(prisma.ticket.upsert).not.toHaveBeenCalled()
    })
  })

  describe('update ticket', () => {
    const ticketId = 'ticket-123'

    it('should successfully update an existing ticket', async () => {
      const formData = createTicketFormData({
        title: 'Updated Ticket',
        content: 'Updated content',
        deadline: '2025-12-31',
        bounty: '200.00'
      })

      // Redirect throws an error in Next.js, so we expect this to throw
      await expect(
        upsertTicket(ticketId, EMPTY_ACTION_STATE, formData)
      ).rejects.toThrow()

      // Verify ticket lookup
      expect(prisma.ticket.findUnique).toHaveBeenCalledWith({
        where: { id: ticketId }
      })

      // Verify permissions check was called
      expect(getPermissions).toHaveBeenCalledWith({
        userId: mockUser.id,
        organizationId: mockTicket.organizationId,
        resource: {
          type: 'ticket',
          id: mockTicket.id,
          userId: mockTicket.userId,
        },
      })

      // Verify ticket update
      expect(prisma.ticket.upsert).toHaveBeenCalledWith({
        where: { id: ticketId },
        update: expect.objectContaining({
          title: 'Updated Ticket',
          content: 'Updated content',
          deadline: '2025-12-31',
          bounty: toCent(200),
          userId: mockUser.id,
        }),
        create: expect.any(Object)
      })

      // Verify cookie and redirect
      expect(setCookieByKey).toHaveBeenCalledWith('toast', 'Ticket Updated')
      expect(redirect).toHaveBeenCalledWith(ticketPath(ticketId))
    })

    it('should return error when ticket not found', async () => {
      asMockObject(prisma.ticket).findUnique.mockResolvedValue(null)

      const formData = createTicketFormData()
      const result = await upsertTicket(ticketId, EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toBe('Ticket not found')
      expect(prisma.ticket.upsert).not.toHaveBeenCalled()
    })

    it('should return error when user is not owner', async () => {
      asMock(getPermissions).mockResolvedValue(createMockPermissions({
        isResourceOwner: false, // Not owner
        canUpdateTicket: true,
      }))

      const formData = createTicketFormData()
      const result = await upsertTicket(ticketId, EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toBe('Not authorized to update this ticket')
      expect(prisma.ticket.upsert).not.toHaveBeenCalled()
    })
  })

  it('should handle database errors gracefully', async () => {
    const error = new Error('Database connection failed')
    asMockObject(prisma.ticket).upsert.mockRejectedValue(error)

    const formData = createTicketFormData()
    const result = await upsertTicket(undefined, EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Database connection failed')
    expect(result.payload).toEqual(formData)
  })

  it('should require active organization for new tickets', async () => {
    // Pass null explicitly - undefined triggers default org creation in mockAuthContext
    asMock(getAuthOrRedirect).mockResolvedValue({
      user: mockUser,
      activeOrganization: null,
      session: {
        id: 'session-1',
        userId: mockUser.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        refreshedAt: null,
      },
      fresh: true,
    } as any)

    const formData = createTicketFormData()

    // Without an active organization, the action throws when accessing activeOrganization!.id
    // (the error also re-throws in the catch block when trying to log to Sentry)
    await expect(
      upsertTicket(undefined, EMPTY_ACTION_STATE, formData)
    ).rejects.toThrow("Cannot read properties of null")
  })
})
