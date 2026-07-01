import { requestJson } from './recipesApi';
import type {
  CommunityComment,
  CommunityCommentCreate,
  CommunityCommentUpdate,
  CommunityPost,
  CommunityPostCreate,
  CommunityPostUpdate,
} from '../types/recipes';

export async function createCommunityPost(
  post: CommunityPostCreate,
): Promise<CommunityPost> {
  return requestJson<CommunityPost>('/community/posts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(post),
  });
}

export async function getCommunityPosts(): Promise<CommunityPost[]> {
  return requestJson<CommunityPost[]>('/community/posts');
}

export async function updateCommunityPost(
  postId: number,
  post: CommunityPostUpdate,
): Promise<CommunityPost> {
  return requestJson<CommunityPost>(`/community/posts/${postId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(post),
  });
}

export async function deleteCommunityPost(postId: number): Promise<void> {
  await requestJson<{ message: string }>(`/community/posts/${postId}`, {
    method: 'DELETE',
  });
}

export async function createCommunityComment(
  postId: number,
  comment: CommunityCommentCreate,
): Promise<CommunityComment> {
  return requestJson<CommunityComment>(`/community/posts/${postId}/comments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(comment),
  });
}

export async function getCommunityComments(
  postId: number,
): Promise<CommunityComment[]> {
  return requestJson<CommunityComment[]>(`/community/posts/${postId}/comments`);
}

export async function updateCommunityComment(
  commentId: number,
  comment: CommunityCommentUpdate,
): Promise<CommunityComment> {
  return requestJson<CommunityComment>(`/community/comments/${commentId}`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(comment),
  });
}

export async function deleteCommunityComment(commentId: number): Promise<void> {
  await requestJson<{ message: string }>(`/community/comments/${commentId}`, {
    method: 'DELETE',
  });
}
