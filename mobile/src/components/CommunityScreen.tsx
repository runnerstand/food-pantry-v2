import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createCommunityComment,
  createCommunityPost,
  deleteCommunityComment,
  deleteCommunityPost,
  getCommunityComments,
  getCommunityPosts,
  updateCommunityComment,
  updateCommunityPost,
} from '../services/communityApi';
import { getIngredientCategories } from '../services/recipesApi';
import type {
  CommunityComment,
  CommunityPost,
  IngredientCategory,
} from '../types/recipes';

const LOCAL_CREATOR_ID = 'local-user';
const MAX_CAPTION_LENGTH = 200;
const MAX_COMMENT_LENGTH = 500;

type CommunityStatus = 'idle' | 'loading' | 'refreshing' | 'error';
type SubmitStatus = 'idle' | 'saving' | 'success' | 'error';

type CommunityFeedScreenProps = {
  refreshKey: number;
  successMessage: string;
  onEditPost: (post: CommunityPost) => void;
};

type CommunityCreateScreenProps = {
  editingPost: CommunityPost | null;
  onCancelEdit: () => void;
  onSaved: (message: string) => void;
};

export function CommunityFeedScreen({
  refreshKey,
  successMessage,
  onEditPost,
}: CommunityFeedScreenProps) {
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [status, setStatus] = useState<CommunityStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [mutationStatus, setMutationStatus] = useState<SubmitStatus>('idle');
  const [mutationMessage, setMutationMessage] = useState('');
  const [deletingPostId, setDeletingPostId] = useState<number | null>(null);
  const [expandedCommentPostIds, setExpandedCommentPostIds] = useState<
    number[]
  >([]);
  const [commentsByPostId, setCommentsByPostId] = useState<
    Record<number, CommunityComment[]>
  >({});
  const [commentStatusByPostId, setCommentStatusByPostId] = useState<
    Record<number, CommunityStatus>
  >({});
  const [commentErrorByPostId, setCommentErrorByPostId] = useState<
    Record<number, string>
  >({});
  const [commentTextByPostId, setCommentTextByPostId] = useState<
    Record<number, string>
  >({});
  const [commentSubmitStatusByPostId, setCommentSubmitStatusByPostId] =
    useState<Record<number, SubmitStatus>>({});
  const [commentMessageByPostId, setCommentMessageByPostId] = useState<
    Record<number, string>
  >({});
  const [editingCommentByPostId, setEditingCommentByPostId] = useState<
    Record<number, CommunityComment | undefined>
  >({});
  const [deletingCommentId, setDeletingCommentId] = useState<number | null>(
    null,
  );

  const isLoading = status === 'loading';
  const isRefreshing = status === 'refreshing';
  const visibleMessage = mutationMessage || successMessage;
  const visibleMessageIsError = mutationStatus === 'error';

  useEffect(() => {
    void loadPosts('loading');
  }, [refreshKey]);

  async function loadPosts(mode: 'loading' | 'refreshing' = 'loading') {
    setStatus(mode);
    setErrorMessage('');

    try {
      setPosts(await getCommunityPosts());
      setStatus('idle');
    } catch (error) {
      setStatus('error');
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not load community posts. Check that the API is running.',
      );
    }
  }

  async function loadComments(
    postId: number,
    mode: 'loading' | 'refreshing' = 'loading',
  ) {
    setCommentStatusByPostId((currentStatuses) => ({
      ...currentStatuses,
      [postId]: mode,
    }));
    setCommentErrorByPostId((currentErrors) => ({
      ...currentErrors,
      [postId]: '',
    }));

    try {
      const comments = await getCommunityComments(postId);

      setCommentsByPostId((currentComments) => ({
        ...currentComments,
        [postId]: comments,
      }));
      setCommentStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [postId]: 'idle',
      }));
    } catch (error) {
      setCommentStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [postId]: 'error',
      }));
      setCommentErrorByPostId((currentErrors) => ({
        ...currentErrors,
        [postId]:
          error instanceof Error
            ? error.message
            : 'Could not load comments for this post.',
      }));
    }
  }

  function toggleComments(postId: number) {
    const isExpanded = expandedCommentPostIds.includes(postId);

    if (isExpanded) {
      setExpandedCommentPostIds(
        expandedCommentPostIds.filter((expandedPostId) => expandedPostId !== postId),
      );
      return;
    }

    setExpandedCommentPostIds([...expandedCommentPostIds, postId]);

    if (!commentsByPostId[postId]) {
      void loadComments(postId);
    }
  }

  function confirmDeletePost(post: CommunityPost) {
    Alert.alert('Delete shared recipe?', `Remove ${post.title} from Community?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: () => void removePost(post),
        style: 'destructive',
      },
    ]);
  }

  async function removePost(post: CommunityPost) {
    if (deletingPostId !== null) {
      return;
    }

    setDeletingPostId(post.id);
    setMutationStatus('idle');
    setMutationMessage('');

    try {
      await deleteCommunityPost(post.id);
      setMutationStatus('success');
      setMutationMessage('Shared recipe deleted.');
      await loadPosts('refreshing');
    } catch (error) {
      setMutationStatus('error');
      setMutationMessage(
        error instanceof Error
          ? error.message
          : 'Could not delete this shared recipe.',
      );
    } finally {
      setDeletingPostId(null);
    }
  }

  function updateCommentText(postId: number, text: string) {
    setCommentTextByPostId((currentText) => ({
      ...currentText,
      [postId]: text,
    }));
    setCommentSubmitStatusByPostId((currentStatuses) => ({
      ...currentStatuses,
      [postId]: 'idle',
    }));
    setCommentMessageByPostId((currentMessages) => ({
      ...currentMessages,
      [postId]: '',
    }));
  }

  function startEditingComment(comment: CommunityComment) {
    setEditingCommentByPostId((currentComments) => ({
      ...currentComments,
      [comment.post_id]: comment,
    }));
    setCommentTextByPostId((currentText) => ({
      ...currentText,
      [comment.post_id]: comment.comment_text,
    }));
    setCommentSubmitStatusByPostId((currentStatuses) => ({
      ...currentStatuses,
      [comment.post_id]: 'idle',
    }));
    setCommentMessageByPostId((currentMessages) => ({
      ...currentMessages,
      [comment.post_id]: '',
    }));
  }

  function cancelEditingComment(postId: number) {
    setEditingCommentByPostId((currentComments) => ({
      ...currentComments,
      [postId]: undefined,
    }));
    setCommentTextByPostId((currentText) => ({
      ...currentText,
      [postId]: '',
    }));
    setCommentSubmitStatusByPostId((currentStatuses) => ({
      ...currentStatuses,
      [postId]: 'idle',
    }));
    setCommentMessageByPostId((currentMessages) => ({
      ...currentMessages,
      [postId]: '',
    }));
  }

  async function submitComment(postId: number) {
    const commentText = (commentTextByPostId[postId] ?? '').trim();
    const editingComment = editingCommentByPostId[postId];

    if (!commentText) {
      setCommentSubmitStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [postId]: 'error',
      }));
      setCommentMessageByPostId((currentMessages) => ({
        ...currentMessages,
        [postId]: 'Enter a comment before posting.',
      }));
      return;
    }

    if (commentText.length > MAX_COMMENT_LENGTH) {
      setCommentSubmitStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [postId]: 'error',
      }));
      setCommentMessageByPostId((currentMessages) => ({
        ...currentMessages,
        [postId]: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`,
      }));
      return;
    }

    setCommentSubmitStatusByPostId((currentStatuses) => ({
      ...currentStatuses,
      [postId]: 'saving',
    }));
    setCommentMessageByPostId((currentMessages) => ({
      ...currentMessages,
      [postId]: '',
    }));

    try {
      if (editingComment) {
        await updateCommunityComment(editingComment.id, {
          comment_text: commentText,
        });
      } else {
        await createCommunityComment(postId, { comment_text: commentText });
      }

      setCommentTextByPostId((currentText) => ({
        ...currentText,
        [postId]: '',
      }));
      setEditingCommentByPostId((currentComments) => ({
        ...currentComments,
        [postId]: undefined,
      }));
      setCommentSubmitStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [postId]: 'success',
      }));
      setCommentMessageByPostId((currentMessages) => ({
        ...currentMessages,
        [postId]: editingComment ? 'Comment updated.' : 'Comment posted.',
      }));
      await loadComments(postId, 'refreshing');
    } catch (error) {
      setCommentSubmitStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [postId]: 'error',
      }));
      setCommentMessageByPostId((currentMessages) => ({
        ...currentMessages,
        [postId]:
          error instanceof Error ? error.message : 'Could not save this comment.',
      }));
    }
  }

  function confirmDeleteComment(comment: CommunityComment) {
    Alert.alert('Delete comment?', 'Remove this comment from the post?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        onPress: () => void removeComment(comment),
        style: 'destructive',
      },
    ]);
  }

  async function removeComment(comment: CommunityComment) {
    if (deletingCommentId !== null) {
      return;
    }

    setDeletingCommentId(comment.id);
    setCommentSubmitStatusByPostId((currentStatuses) => ({
      ...currentStatuses,
      [comment.post_id]: 'idle',
    }));
    setCommentMessageByPostId((currentMessages) => ({
      ...currentMessages,
      [comment.post_id]: '',
    }));

    try {
      await deleteCommunityComment(comment.id);
      setCommentSubmitStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [comment.post_id]: 'success',
      }));
      setCommentMessageByPostId((currentMessages) => ({
        ...currentMessages,
        [comment.post_id]: 'Comment deleted.',
      }));
      await loadComments(comment.post_id, 'refreshing');
    } catch (error) {
      setCommentSubmitStatusByPostId((currentStatuses) => ({
        ...currentStatuses,
        [comment.post_id]: 'error',
      }));
      setCommentMessageByPostId((currentMessages) => ({
        ...currentMessages,
        [comment.post_id]:
          error instanceof Error
            ? error.message
            : 'Could not delete this comment.',
      }));
    } finally {
      setDeletingCommentId(null);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadPosts('refreshing')}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>Home</Text>
        <Text style={styles.description}>
          Local community recipes shared from this device.
        </Text>
      </View>

      {visibleMessage ? (
        <Text
          style={
            visibleMessageIsError
              ? styles.mutationErrorText
              : styles.mutationSuccessText
          }
        >
          {visibleMessage}
        </Text>
      ) : null}

      {isLoading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator color="#2f6f4e" />
          <Text style={styles.stateText}>Loading ingredient catalogue...</Text>
        </View>
      ) : null}

      {!isLoading && errorMessage ? (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadPosts('loading')}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={styles.primaryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {!isLoading && !errorMessage && posts.length === 0 ? (
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>No shared recipes yet</Text>
          <Text style={styles.stateText}>
            Share a recipe from Create and it will appear here.
          </Text>
        </View>
      ) : null}

      {!isLoading && !errorMessage && posts.length > 0 ? (
        <View style={styles.feed}>
          {posts.map((post) => {
            const isCommentsExpanded = expandedCommentPostIds.includes(post.id);
            const comments = commentsByPostId[post.id] ?? [];
            const commentStatus = commentStatusByPostId[post.id] ?? 'idle';
            const commentError = commentErrorByPostId[post.id] ?? '';
            const commentText = commentTextByPostId[post.id] ?? '';
            const commentSubmitStatus =
              commentSubmitStatusByPostId[post.id] ?? 'idle';
            const commentMessage = commentMessageByPostId[post.id] ?? '';
            const editingComment = editingCommentByPostId[post.id];
            const isSavingComment = commentSubmitStatus === 'saving';

            return (
              <View key={post.id} style={styles.postCard}>
                <Text style={styles.creatorText}>{post.creator_name}</Text>
                <Text style={styles.postTitle}>{post.title}</Text>
                <Text style={styles.postMeta}>
                  Ingredients: {post.ingredients_json.join(', ')}
                </Text>
                <Text style={styles.captionText}>
                  {post.caption || 'No caption'}
                </Text>
                <Text style={styles.postMeta}>
                  Shared {formatPostDate(post.created_at)}
                </Text>
                {post.creator_id === LOCAL_CREATOR_ID ? (
                  <View style={styles.postActions}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={deletingPostId === post.id}
                      onPress={() => onEditPost(post)}
                      style={({ pressed }) => [
                        styles.secondaryButton,
                        pressed && deletingPostId !== post.id
                          ? styles.secondaryButtonPressed
                          : null,
                        deletingPostId === post.id
                          ? styles.secondaryButtonDisabled
                          : null,
                      ]}
                    >
                      <Text style={styles.secondaryButtonText}>Edit</Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      disabled={deletingPostId === post.id}
                      onPress={() => confirmDeletePost(post)}
                      style={({ pressed }) => [
                        styles.deleteButton,
                        pressed && deletingPostId !== post.id
                          ? styles.deleteButtonPressed
                          : null,
                        deletingPostId === post.id
                          ? styles.deleteButtonDisabled
                          : null,
                      ]}
                    >
                      <Text style={styles.deleteButtonText}>
                        {deletingPostId === post.id ? 'Deleting...' : 'Delete'}
                      </Text>
                    </Pressable>
                  </View>
                ) : null}

                <View style={styles.commentsSection}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => toggleComments(post.id)}
                    style={({ pressed }) => [
                      styles.commentToggleButton,
                      pressed ? styles.secondaryButtonPressed : null,
                    ]}
                  >
                    <Text style={styles.commentToggleButtonText}>
                      {isCommentsExpanded
                        ? 'Hide Comments'
                        : comments.length > 0
                          ? `Show Comments (${comments.length})`
                          : 'Show Comments'}
                    </Text>
                  </Pressable>

                  {isCommentsExpanded ? (
                    <View style={styles.commentsPanel}>
                      {commentStatus === 'loading' ? (
                        <View style={styles.inlineStateRow}>
                          <ActivityIndicator color="#2f6f4e" />
                          <Text style={styles.stateText}>Loading comments...</Text>
                        </View>
                      ) : null}

                      {commentError ? (
                        <View style={styles.inlineStateBox}>
                          <Text style={styles.errorText}>{commentError}</Text>
                          <Pressable
                            accessibilityRole="button"
                            onPress={() => void loadComments(post.id)}
                            style={({ pressed }) => [
                              styles.secondaryButton,
                              pressed ? styles.secondaryButtonPressed : null,
                            ]}
                          >
                            <Text style={styles.secondaryButtonText}>Retry</Text>
                          </Pressable>
                        </View>
                      ) : null}

                      {commentStatus !== 'loading' &&
                      !commentError &&
                      comments.length === 0 ? (
                        <Text style={styles.stateText}>No comments yet.</Text>
                      ) : null}

                      {commentStatus !== 'loading' &&
                      !commentError &&
                      comments.length > 0 ? (
                        <View style={styles.commentList}>
                          {comments.map((comment) => (
                            <View key={comment.id} style={styles.commentItem}>
                              <Text style={styles.commentCreatorText}>
                                {comment.creator_name}
                              </Text>
                              <Text style={styles.commentText}>
                                {comment.comment_text}
                              </Text>
                              <Text style={styles.postMeta}>
                                {formatCommentDate(comment.created_at)}
                                {comment.updated_at !== comment.created_at
                                  ? ' · edited'
                                  : ''}
                              </Text>

                              {comment.creator_id === LOCAL_CREATOR_ID ? (
                                <View style={styles.postActions}>
                                  <Pressable
                                    accessibilityRole="button"
                                    disabled={isSavingComment}
                                    onPress={() => startEditingComment(comment)}
                                    style={({ pressed }) => [
                                      styles.smallSecondaryButton,
                                      pressed && !isSavingComment
                                        ? styles.secondaryButtonPressed
                                        : null,
                                      isSavingComment
                                        ? styles.secondaryButtonDisabled
                                        : null,
                                    ]}
                                  >
                                    <Text style={styles.smallSecondaryButtonText}>
                                      Edit
                                    </Text>
                                  </Pressable>

                                  <Pressable
                                    accessibilityRole="button"
                                    disabled={deletingCommentId === comment.id}
                                    onPress={() => confirmDeleteComment(comment)}
                                    style={({ pressed }) => [
                                      styles.smallDeleteButton,
                                      pressed && deletingCommentId !== comment.id
                                        ? styles.deleteButtonPressed
                                        : null,
                                      deletingCommentId === comment.id
                                        ? styles.deleteButtonDisabled
                                        : null,
                                    ]}
                                  >
                                    <Text style={styles.smallDeleteButtonText}>
                                      {deletingCommentId === comment.id
                                        ? 'Deleting...'
                                        : 'Delete'}
                                    </Text>
                                  </Pressable>
                                </View>
                              ) : null}
                            </View>
                          ))}
                        </View>
                      ) : null}

                      <View style={styles.commentForm}>
                        <Text style={styles.label}>
                          {editingComment ? 'Edit comment' : 'Add a comment'}
                        </Text>
                        <TextInput
                          editable={!isSavingComment}
                          maxLength={MAX_COMMENT_LENGTH}
                          multiline
                          onChangeText={(text) => updateCommentText(post.id, text)}
                          placeholder="Write a comment"
                          style={styles.commentInput}
                          value={commentText}
                        />
                        <Text style={styles.characterCount}>
                          {commentText.length}/{MAX_COMMENT_LENGTH}
                        </Text>

                        <View style={styles.formActions}>
                          <Pressable
                            accessibilityRole="button"
                            disabled={isSavingComment}
                            onPress={() => void submitComment(post.id)}
                            style={({ pressed }) => [
                              styles.primaryButton,
                              styles.formActionButton,
                              pressed && !isSavingComment
                                ? styles.primaryButtonPressed
                                : null,
                              isSavingComment
                                ? styles.primaryButtonDisabled
                                : null,
                            ]}
                          >
                            {isSavingComment ? (
                              <ActivityIndicator color="#ffffff" />
                            ) : (
                              <Text style={styles.primaryButtonText}>
                                {editingComment ? 'Save Changes' : 'Post Comment'}
                              </Text>
                            )}
                          </Pressable>

                          {editingComment ? (
                            <Pressable
                              accessibilityRole="button"
                              disabled={isSavingComment}
                              onPress={() => cancelEditingComment(post.id)}
                              style={({ pressed }) => [
                                styles.secondaryButton,
                                styles.formActionButton,
                                pressed && !isSavingComment
                                  ? styles.secondaryButtonPressed
                                  : null,
                                isSavingComment
                                  ? styles.secondaryButtonDisabled
                                  : null,
                              ]}
                            >
                              <Text style={styles.secondaryButtonText}>Cancel</Text>
                            </Pressable>
                          ) : null}
                        </View>

                        {commentMessage ? (
                          <Text
                            style={
                              commentSubmitStatus === 'error'
                                ? styles.mutationErrorText
                                : styles.mutationSuccessText
                            }
                          >
                            {commentMessage}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  ) : null}
                </View>
              </View>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}

export function CommunityCreateScreen({
  editingPost,
  onCancelEdit,
  onSaved,
}: CommunityCreateScreenProps) {
  const [ingredientCatalogue, setIngredientCatalogue] = useState<
    IngredientCategory[]
  >([]);
  const [status, setStatus] = useState<CommunityStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitStatus, setSubmitStatus] = useState<SubmitStatus>('idle');
  const [submitMessage, setSubmitMessage] = useState('');
  const [titleText, setTitleText] = useState('');
  const [ingredientSearchText, setIngredientSearchText] = useState('');
  const [selectedIngredients, setSelectedIngredients] = useState<string[]>([]);
  const [captionText, setCaptionText] = useState('');

  const isLoading = status === 'loading';
  const isRefreshing = status === 'refreshing';
  const isSaving = submitStatus === 'saving';
  const isEditing = editingPost !== null;
  const filteredIngredients = useMemo(() => {
    const query = ingredientSearchText.trim().toLowerCase();
    const unselectedIngredients = ingredientCatalogue.filter(
      (ingredient) => !selectedIngredients.includes(ingredient.name),
    );

    if (!query) {
      return unselectedIngredients.slice(0, 8);
    }

    return unselectedIngredients
      .filter(
        (ingredient) =>
          ingredient.name.includes(query) || ingredient.category.includes(query),
      )
      .slice(0, 8);
  }, [ingredientCatalogue, ingredientSearchText, selectedIngredients]);

  useEffect(() => {
    void loadIngredientCatalogue('loading');
  }, []);

  useEffect(() => {
    if (editingPost) {
      setTitleText(editingPost.title);
      setIngredientSearchText('');
      setSelectedIngredients(editingPost.ingredients_json);
      setCaptionText(editingPost.caption);
      setSubmitStatus('idle');
      setSubmitMessage('');
      return;
    }

    resetForm();
  }, [editingPost]);

  async function loadIngredientCatalogue(
    mode: 'loading' | 'refreshing' = 'loading',
  ) {
    setStatus(mode);
    setErrorMessage('');

    try {
      setIngredientCatalogue(await getIngredientCategories());
      setStatus('idle');
    } catch (error) {
      setStatus('error');
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Could not load ingredients. Check that the API is running.',
      );
    }
  }

  function validateForm(): string | null {
    if (!titleText.trim()) {
      return isEditing
        ? 'Enter a recipe title before saving.'
        : 'Enter a recipe title before sharing.';
    }

    if (selectedIngredients.length === 0) {
      return isEditing
        ? 'Select at least one ingredient before saving.'
        : 'Select at least one ingredient before sharing.';
    }

    if (captionText.length > MAX_CAPTION_LENGTH) {
      return `Caption must be ${MAX_CAPTION_LENGTH} characters or fewer.`;
    }

    return null;
  }

  async function shareRecipe() {
    const validationMessage = validateForm();

    if (validationMessage) {
      setSubmitStatus('error');
      setSubmitMessage(validationMessage);
      return;
    }

    setSubmitStatus('saving');
    setSubmitMessage('');

    try {
      const payload = {
        title: titleText.trim(),
        ingredients: selectedIngredients,
        caption: captionText.trim(),
      };

      if (editingPost === null) {
        await createCommunityPost(payload);
      } else {
        await updateCommunityPost(editingPost.id, payload);
      }

      const successMessage = editingPost === null ? 'Recipe shared.' : 'Changes saved.';
      resetForm();
      setSubmitStatus('success');
      setSubmitMessage(successMessage);
      onSaved(successMessage);
    } catch (error) {
      setSubmitStatus('error');
      setSubmitMessage(
        error instanceof Error
          ? error.message
          : editingPost === null
            ? 'Could not share this recipe. Check that the API is running.'
            : 'Could not save changes. Check that the API is running.',
      );
    }
  }

  function resetForm() {
    setTitleText('');
    setIngredientSearchText('');
    setSelectedIngredients([]);
    setCaptionText('');
  }

  function cancelEditingPost() {
    resetForm();
    setSubmitStatus('idle');
    setSubmitMessage('');
    onCancelEdit();
  }

  function addIngredient(ingredient: string) {
    setSelectedIngredients([...selectedIngredients, ingredient]);
    setIngredientSearchText('');
    setSubmitMessage('');
    setSubmitStatus('idle');
  }

  function removeIngredient(ingredientToRemove: string) {
    setSelectedIngredients(
      selectedIngredients.filter(
        (ingredient) => ingredient !== ingredientToRemove,
      ),
    );
    setSubmitMessage('');
    setSubmitStatus('idle');
  }

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={() => void loadIngredientCatalogue('refreshing')}
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.title}>{isEditing ? 'Edit Recipe' : 'Create'}</Text>
        <Text style={styles.description}>
          Share a simple local recipe post using supported pantry ingredients.
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.stateBox}>
          <ActivityIndicator color="#2f6f4e" />
          <Text style={styles.stateText}>Loading community feed...</Text>
        </View>
      ) : null}

      {!isLoading && errorMessage ? (
        <View style={styles.stateBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void loadIngredientCatalogue('loading')}
            style={({ pressed }) => [
              styles.primaryButton,
              pressed ? styles.primaryButtonPressed : null,
            ]}
          >
            <Text style={styles.primaryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}

      {!isLoading && !errorMessage ? (
        <>
          <View style={styles.shareBox}>
            <Text style={styles.sectionTitle}>
              {isEditing ? 'Edit Shared Recipe' : 'Share Recipe'}
            </Text>
            <Text style={styles.label}>Recipe title</Text>
            <TextInput
              editable={!isSaving}
              onChangeText={setTitleText}
              placeholder="Example: Tomato Egg Rice"
              style={styles.textInput}
              value={titleText}
            />

            <Text style={styles.label}>Ingredients</Text>
            <TextInput
              autoCapitalize="none"
              editable={!isSaving}
              onChangeText={setIngredientSearchText}
              placeholder="Search ingredient catalogue"
              style={styles.textInput}
              value={ingredientSearchText}
            />
            {filteredIngredients.length > 0 ? (
              <View style={styles.ingredientChoiceList}>
                {filteredIngredients.map((ingredient) => (
                  <Pressable
                    accessibilityRole="button"
                    key={ingredient.name}
                    disabled={isSaving}
                    onPress={() => addIngredient(ingredient.name)}
                    style={({ pressed }) => [
                      styles.ingredientChoice,
                      pressed && !isSaving
                        ? styles.ingredientChoicePressed
                        : null,
                      isSaving ? styles.choiceDisabled : null,
                    ]}
                  >
                    <Text style={styles.ingredientChoiceText}>
                      {ingredient.name}
                    </Text>
                    <Text style={styles.ingredientCategoryText}>
                      {ingredient.category}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={styles.stateText}>No matching ingredients.</Text>
            )}

            {selectedIngredients.length > 0 ? (
              <View style={styles.selectedIngredientList}>
                {selectedIngredients.map((ingredient) => (
                  <Pressable
                    accessibilityRole="button"
                    key={ingredient}
                    disabled={isSaving}
                    onPress={() => removeIngredient(ingredient)}
                    style={({ pressed }) => [
                      styles.selectedIngredient,
                      pressed && !isSaving
                        ? styles.selectedIngredientPressed
                        : null,
                      isSaving ? styles.choiceDisabled : null,
                    ]}
                  >
                    <Text style={styles.selectedIngredientText}>
                      {ingredient} x
                    </Text>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <Text style={styles.label}>Caption</Text>
            <TextInput
              editable={!isSaving}
              maxLength={MAX_CAPTION_LENGTH}
              multiline
              onChangeText={setCaptionText}
              placeholder="Add a short note"
              style={styles.captionInput}
              value={captionText}
            />
            <Text style={styles.characterCount}>
              {captionText.length}/{MAX_CAPTION_LENGTH}
            </Text>

            <View style={styles.formActions}>
              <Pressable
                accessibilityRole="button"
                disabled={isSaving}
                onPress={() => void shareRecipe()}
                style={({ pressed }) => [
                  styles.primaryButton,
                  styles.formActionButton,
                  pressed && !isSaving ? styles.primaryButtonPressed : null,
                  isSaving ? styles.primaryButtonDisabled : null,
                ]}
              >
                {isSaving ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    {isEditing ? 'Save Changes' : 'Share Recipe'}
                  </Text>
                )}
              </Pressable>

              {isEditing ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={isSaving}
                  onPress={cancelEditingPost}
                  style={({ pressed }) => [
                    styles.secondaryButton,
                    styles.formActionButton,
                    pressed && !isSaving ? styles.secondaryButtonPressed : null,
                    isSaving ? styles.secondaryButtonDisabled : null,
                  ]}
                >
                  <Text style={styles.secondaryButtonText}>Cancel</Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          {submitMessage ? (
            <Text
              style={
                submitStatus === 'error'
                  ? styles.mutationErrorText
                  : styles.mutationSuccessText
              }
            >
              {submitMessage}
            </Text>
          ) : null}

        </>
      ) : null}
    </ScrollView>
  );
}

function formatPostDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function formatCommentDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

const styles = StyleSheet.create({
  content: {
    gap: 18,
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    gap: 10,
  },
  title: {
    color: '#1f2933',
    fontSize: 30,
    fontWeight: '700',
  },
  description: {
    color: '#52616b',
    fontSize: 16,
    lineHeight: 22,
  },
  shareBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  feed: {
    gap: 12,
  },
  postCard: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 8,
    padding: 16,
  },
  creatorText: {
    color: '#2f6f4e',
    fontSize: 14,
    fontWeight: '700',
  },
  postTitle: {
    color: '#1f2933',
    fontSize: 20,
    fontWeight: '700',
  },
  captionText: {
    color: '#42515a',
    fontSize: 15,
    lineHeight: 21,
  },
  postMeta: {
    color: '#64748b',
    fontSize: 14,
    lineHeight: 20,
  },
  postActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  commentsSection: {
    borderColor: '#e5e7eb',
    borderTopWidth: 1,
    gap: 10,
    marginTop: 4,
    paddingTop: 10,
  },
  commentToggleButton: {
    alignSelf: 'flex-start',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  commentToggleButtonText: {
    color: '#42515a',
    fontSize: 14,
    fontWeight: '700',
  },
  commentsPanel: {
    gap: 12,
  },
  inlineStateRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  inlineStateBox: {
    gap: 8,
  },
  commentList: {
    gap: 10,
  },
  commentItem: {
    backgroundColor: '#f8faf8',
    borderColor: '#e5e7eb',
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
    padding: 12,
  },
  commentCreatorText: {
    color: '#2f6f4e',
    fontSize: 13,
    fontWeight: '700',
  },
  commentText: {
    color: '#42515a',
    fontSize: 15,
    lineHeight: 21,
  },
  commentForm: {
    gap: 8,
  },
  commentInput: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1f2933',
    fontSize: 15,
    minHeight: 74,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
  },
  smallSecondaryButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: '#2f6f4e',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallSecondaryButtonText: {
    color: '#2f6f4e',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  smallDeleteButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: '#dc2626',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 34,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  smallDeleteButtonText: {
    color: '#b91c1c',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  sectionTitle: {
    color: '#1f2933',
    fontSize: 20,
    fontWeight: '700',
  },
  label: {
    color: '#52616b',
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
  },
  textInput: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1f2933',
    fontSize: 16,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  captionInput: {
    backgroundColor: '#ffffff',
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    color: '#1f2933',
    fontSize: 16,
    minHeight: 80,
    paddingHorizontal: 12,
    paddingVertical: 10,
    textAlignVertical: 'top',
  },
  characterCount: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'right',
  },
  ingredientChoiceList: {
    gap: 8,
  },
  ingredientChoice: {
    borderColor: '#cbd5cf',
    borderRadius: 8,
    borderWidth: 1,
    gap: 2,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  ingredientChoicePressed: {
    backgroundColor: '#e3efe7',
  },
  ingredientChoiceText: {
    color: '#42515a',
    fontSize: 15,
    fontWeight: '700',
  },
  ingredientCategoryText: {
    color: '#64748b',
    fontSize: 13,
    lineHeight: 18,
  },
  selectedIngredientList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  selectedIngredient: {
    backgroundColor: '#e3efe7',
    borderColor: '#2f6f4e',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  selectedIngredientPressed: {
    backgroundColor: '#d4e7d9',
  },
  choiceDisabled: {
    opacity: 0.6,
  },
  selectedIngredientText: {
    color: '#2f6f4e',
    fontSize: 14,
    fontWeight: '700',
  },
  stateBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d5ddd7',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 16,
  },
  stateTitle: {
    color: '#1f2933',
    fontSize: 20,
    fontWeight: '700',
  },
  stateText: {
    color: '#52616b',
    fontSize: 15,
    lineHeight: 21,
  },
  errorText: {
    color: '#b91c1c',
    fontSize: 15,
    lineHeight: 21,
  },
  mutationErrorText: {
    color: '#b91c1c',
    fontSize: 14,
    lineHeight: 20,
  },
  mutationSuccessText: {
    color: '#2f6f4e',
    fontSize: 14,
    lineHeight: 20,
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#2f6f4e',
    borderRadius: 8,
    justifyContent: 'center',
    minHeight: 46,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryButtonPressed: {
    backgroundColor: '#25583e',
  },
  primaryButtonDisabled: {
    backgroundColor: '#9aa6a0',
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  formActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  formActionButton: {
    flexGrow: 1,
  },
  secondaryButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: '#2f6f4e',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  secondaryButtonPressed: {
    backgroundColor: '#e3efe7',
  },
  secondaryButtonDisabled: {
    backgroundColor: '#f3f4f6',
    borderColor: '#9ca3af',
  },
  secondaryButtonText: {
    color: '#2f6f4e',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  deleteButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    borderColor: '#dc2626',
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  deleteButtonPressed: {
    backgroundColor: '#fee2e2',
  },
  deleteButtonDisabled: {
    backgroundColor: '#f3f4f6',
    borderColor: '#9ca3af',
  },
  deleteButtonText: {
    color: '#b91c1c',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
});
