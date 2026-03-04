import { revalidatePath } from 'next/cache'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EMPTY_ACTION_STATE } from '@/components/form/utils/to-action-state'
import { getAuthOrRedirect } from '@/features/auth/queries/get-auth-or-redirect'
import { prisma } from '@/lib/prisma'
import { marketplacePath } from '@/paths'
import {
  createMockBountyBookmark,
  createMockHunterProfile,
  createMockTicket,
  createMockUser,
} from '@/test/factories'
import { createMockActiveOrganization, mockAuthContext } from '@/test/helpers'
import { asMock, asMockObject } from '@/test/types/mocks'
import { deleteBookmark, toggleBookmark, updateBookmarkNotes } from '../toggle-bookmark'

// Mocks
vi.mock('@/features/auth/queries/get-auth-or-redirect', () => ({
  getAuthOrRedirect: vi.fn(),
}))

describe('toggleBookmark', () => {
  const baseUser = createMockUser()
  const mockActiveOrg = createMockActiveOrganization(baseUser.id)
  const authContext = mockAuthContext({ user: baseUser, activeOrganization: mockActiveOrg })
  const mockUser = authContext.user
  const mockHunterProfile = createMockHunterProfile(mockUser.id)
  const mockTicket = createMockTicket(mockUser.id, mockActiveOrg.id, { isPublic: true })

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.hunterProfile).findUnique.mockResolvedValue(mockHunterProfile)
    asMockObject(prisma.ticket).findUnique.mockResolvedValue(mockTicket)
    asMockObject(prisma.bountyBookmark).findUnique.mockResolvedValue(null)
    asMockObject(prisma.bountyBookmark).create.mockResolvedValue(
      createMockBountyBookmark(mockHunterProfile.id, mockTicket.id)
    )
    asMockObject(prisma.bountyBookmark).delete.mockResolvedValue(
      createMockBountyBookmark(mockHunterProfile.id, mockTicket.id)
    )
  })

  describe('creating bookmark', () => {
    it('should create a bookmark when not already bookmarked', async () => {
      const formData = new FormData()
      formData.set('ticketId', mockTicket.id)

      const result = await toggleBookmark(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('SUCCESS')
      expect(result.message).toBe('Bounty saved to bookmarks')
      expect(prisma.bountyBookmark.create).toHaveBeenCalledWith({
        data: {
          hunterProfileId: mockHunterProfile.id,
          ticketId: mockTicket.id,
          notes: undefined,
        },
      })
      expect(revalidatePath).toHaveBeenCalledWith(marketplacePath())
    })

    it('should create a bookmark with notes', async () => {
      const formData = new FormData()
      formData.set('ticketId', mockTicket.id)
      formData.set('notes', 'This looks like a good bounty')

      await toggleBookmark(EMPTY_ACTION_STATE, formData)

      expect(prisma.bountyBookmark.create).toHaveBeenCalledWith({
        data: {
          hunterProfileId: mockHunterProfile.id,
          ticketId: mockTicket.id,
          notes: 'This looks like a good bounty',
        },
      })
    })
  })

  describe('removing bookmark', () => {
    it('should remove a bookmark when already bookmarked', async () => {
      const existingBookmark = createMockBountyBookmark(mockHunterProfile.id, mockTicket.id)
      asMockObject(prisma.bountyBookmark).findUnique.mockResolvedValue(existingBookmark)

      const formData = new FormData()
      formData.set('ticketId', mockTicket.id)

      const result = await toggleBookmark(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('SUCCESS')
      expect(result.message).toBe('Bookmark removed')
      expect(prisma.bountyBookmark.delete).toHaveBeenCalledWith({
        where: { id: existingBookmark.id },
      })
      expect(revalidatePath).toHaveBeenCalledWith(marketplacePath())
    })
  })

  describe('validation', () => {
    it('should require hunter profile', async () => {
      asMockObject(prisma.hunterProfile).findUnique.mockResolvedValue(null)

      const formData = new FormData()
      formData.set('ticketId', mockTicket.id)

      const result = await toggleBookmark(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toBe('You need to set up your hunter profile first')
    })

    it('should require existing ticket', async () => {
      asMockObject(prisma.ticket).findUnique.mockResolvedValue(null)

      const formData = new FormData()
      formData.set('ticketId', 'non-existent-id')

      const result = await toggleBookmark(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toBe('Bounty not found')
    })

    it('should require public ticket', async () => {
      const privateTicket = createMockTicket(mockUser.id, mockActiveOrg.id, { isPublic: false })
      asMockObject(prisma.ticket).findUnique.mockResolvedValue(privateTicket)

      const formData = new FormData()
      formData.set('ticketId', privateTicket.id)

      const result = await toggleBookmark(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
      expect(result.message).toBe('This bounty is not publicly available')
    })

    it('should require ticketId', async () => {
      const formData = new FormData()
      // No ticketId provided

      const result = await toggleBookmark(EMPTY_ACTION_STATE, formData)

      expect(result.status).toBe('ERROR')
    })
  })
})

describe('updateBookmarkNotes', () => {
  const baseUser = createMockUser()
  const mockActiveOrg = createMockActiveOrganization(baseUser.id)
  const authContext = mockAuthContext({ user: baseUser, activeOrganization: mockActiveOrg })
  const mockUser = authContext.user
  const mockHunterProfile = createMockHunterProfile(mockUser.id)
  const mockBookmark = createMockBountyBookmark(mockHunterProfile.id, 'ticket-1')

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.hunterProfile).findUnique.mockResolvedValue(mockHunterProfile)
    asMockObject(prisma.bountyBookmark).findUnique.mockResolvedValue(mockBookmark)
    asMockObject(prisma.bountyBookmark).update.mockResolvedValue({
      ...mockBookmark,
      notes: 'Updated notes',
    })
  })

  it('should update bookmark notes', async () => {
    const formData = new FormData()
    formData.set('bookmarkId', mockBookmark.id)
    formData.set('notes', 'Updated notes')

    const result = await updateBookmarkNotes(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toBe('Notes updated')
    expect(prisma.bountyBookmark.update).toHaveBeenCalledWith({
      where: { id: mockBookmark.id },
      data: { notes: 'Updated notes' },
    })
  })

  it('should not allow updating other users bookmarks', async () => {
    const otherUserBookmark = createMockBountyBookmark('other-hunter-id', 'ticket-1')
    asMockObject(prisma.bountyBookmark).findUnique.mockResolvedValue(otherUserBookmark)

    const formData = new FormData()
    formData.set('bookmarkId', otherUserBookmark.id)
    formData.set('notes', 'Trying to update')

    const result = await updateBookmarkNotes(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Not authorized')
  })
})

describe('deleteBookmark', () => {
  const baseUser = createMockUser()
  const mockActiveOrg = createMockActiveOrganization(baseUser.id)
  const authContext = mockAuthContext({ user: baseUser, activeOrganization: mockActiveOrg })
  const mockUser = authContext.user
  const mockHunterProfile = createMockHunterProfile(mockUser.id)
  const mockBookmark = createMockBountyBookmark(mockHunterProfile.id, 'ticket-1')

  beforeEach(() => {
    vi.clearAllMocks()
    asMock(getAuthOrRedirect).mockResolvedValue(authContext)
    asMockObject(prisma.hunterProfile).findUnique.mockResolvedValue(mockHunterProfile)
    asMockObject(prisma.bountyBookmark).findUnique.mockResolvedValue(mockBookmark)
    asMockObject(prisma.bountyBookmark).delete.mockResolvedValue(mockBookmark)
  })

  it('should delete a bookmark', async () => {
    const formData = new FormData()
    formData.set('bookmarkId', mockBookmark.id)

    const result = await deleteBookmark(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('SUCCESS')
    expect(result.message).toBe('Bookmark deleted')
    expect(prisma.bountyBookmark.delete).toHaveBeenCalledWith({
      where: { id: mockBookmark.id },
    })
  })

  it('should not allow deleting other users bookmarks', async () => {
    const otherUserBookmark = createMockBountyBookmark('other-hunter-id', 'ticket-1')
    asMockObject(prisma.bountyBookmark).findUnique.mockResolvedValue(otherUserBookmark)

    const formData = new FormData()
    formData.set('bookmarkId', otherUserBookmark.id)

    const result = await deleteBookmark(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Not authorized')
  })

  it('should handle non-existent bookmark', async () => {
    asMockObject(prisma.bountyBookmark).findUnique.mockResolvedValue(null)

    const formData = new FormData()
    formData.set('bookmarkId', 'non-existent')

    const result = await deleteBookmark(EMPTY_ACTION_STATE, formData)

    expect(result.status).toBe('ERROR')
    expect(result.message).toBe('Bookmark not found')
  })
})
