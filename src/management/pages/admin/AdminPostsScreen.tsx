"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChatBubbleLeftRightIcon,
  MagnifyingGlassIcon,
  PlusIcon,
  XMarkIcon,
  PhotoIcon,
  ArrowUpTrayIcon,
  TrashIcon,
  CalendarIcon,
  ClockIcon,
  MapPinIcon,
  VideoCameraIcon,
  LanguageIcon,
} from "@heroicons/react/24/outline";
import { postMediaUrl, getAdminToken, adminApi, getAdminCachedData, setAdminCachedData } from "../../lib/api";
import AdminSidebar from "../../components/AdminSidebar";
import SignOutModal from "../../components/SignOutModal";
import DeleteConfirmModal from "../../components/DeleteConfirmModal";
import PostCard, { PostCardData } from "../../components/PostCard";

// In-memory cache for instant zero-latency page transitions
let cachedPostsList: PostCardData[] | null = null;

export default function AdminPostsScreen() {
  const router = useRouter();
  const [isSignOutModalOpen, setIsSignOutModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  // Start with false if cache exists so cards show instantly with zero delay or skeleton

  // Create Post Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postCategory, setPostCategory] = useState("Announcement");
  const [postScheduleDate, setPostScheduleDate] = useState("");
  const [postScheduleTime, setPostScheduleTime] = useState("");
  const [postLocation, setPostLocation] = useState("");
  const [postLanguage, setPostLanguage] = useState("English");
  const [postAuthor, setPostAuthor] = useState("Admin Office");

  const [sendEmailNotification, setSendEmailNotification] = useState(true);
  const files = React.useRef(new Map<string, { file: File; key?: string }>());
  useEffect(() => {
    const previews = files.current;
    return () => { for (const url of previews.keys()) URL.revokeObjectURL(url); };
  }, []);
  function preview(file: File) {
    const url = URL.createObjectURL(file);
    files.current.set(url, { file });
    return url;
  }
  async function mediaKey(url: string) {
    const entry = files.current.get(url);
    if (!entry) return url.match(/\/admin\/media\/(posts\/.+)$/)?.[1] || url;
    if (!entry.key) {
      const res = await adminApi.uploadPostMedia(entry.file);
      if (!res.success || !res.data?.key) throw new Error(res.message || "Media upload failed.");
      entry.key = res.data.key;
    }
    return entry.key;
  }

  // Video State
  const [postVideoUrl, setPostVideoUrl] = useState("");
  const [videoFileName, setVideoFileName] = useState("");

  // Multiple Images State
  const [postImages, setPostImages] = useState<string[]>([]);
  const [imageFileNames, setImageFileNames] = useState<string[]>([]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  // Handle Video File Upload
  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        alert("Video size should be less than 50MB");
        return;
      }
      setVideoFileName(file.name);
      setPostVideoUrl(preview(file));
    }
  };

  const handleRemoveVideo = () => {
    setPostVideoUrl("");
    setVideoFileName("");
  };

  // Handle Multiple Images File Upload
  const handleMultipleImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    fileList.forEach((file) => {
      if (file.size > 10 * 1024 * 1024) {
        alert(`File ${file.name} is larger than 10MB`);
        return;
      }
      const url = preview(file);
      setPostImages(prev => [...prev, url]);
      setImageFileNames(prev => [...prev, file.name]);
    });
  };

  const handleRemoveSingleImage = (indexToRemove: number) => {
    setPostImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    setImageFileNames((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  // Editing post state (null = creating new post, string = editing existing post ID)
  const [editingPostId, setEditingPostId] = useState<string | null>(null);

  // Selected post view modal
  const [selectedPost, setSelectedPost] = useState<PostCardData | null>(null);

  // Delete Confirmation Modal State
  const [postToDelete, setPostToDelete] = useState<PostCardData | null>(null);
  const [isDeletingPost, setIsDeletingPost] = useState(false);

  // Community Posts state initialized directly from instant memory cache
  const [postsList, setPostsList] = useState<PostCardData[]>([]);
  const [hasLoadedPosts, setHasLoadedPosts] = useState(false);

  // Fetch all posts from database via backend API
  const fetchPosts = async () => {
    try {
      const res = await adminApi.getPosts();
      if (res.success && Array.isArray(res.data)) {
        const formatted: PostCardData[] = res.data.map((item: any) => {
          const imagesList = Array.isArray(item.images) ? item.images.map((url: string) => postMediaUrl(url)) : [];
          const primaryImage = postMediaUrl(item.image_url || "") || (imagesList.length > 0 ? imagesList[0] : undefined);

          return {
            id: item.id,
            title: item.title,
            content: item.content,
            category: item.category,
            scheduleDate: item.schedule_date,
            scheduleTime: item.schedule_time,
            location: item.location,
            language: item.language,
            authorName: item.author_name,
            imageUrl: primaryImage,
            images: imagesList,
            videoUrl: postMediaUrl(item.video_url || ""),
            videoFileName: item.video_file_name,
            createdAt: item.created_at
              ? new Date(item.created_at).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })
              : "Recent",
          };
        });
        cachedPostsList = formatted;
        setPostsList(formatted);
        setAdminCachedData("posts", formatted);
      }
    } catch (err) {
      console.error("Failed to load posts from database:", err);
    } finally {
      setHasLoadedPosts(true);
    }
  };

  useEffect(() => {
    if (cachedPostsList) {
      setPostsList(cachedPostsList);
      setHasLoadedPosts(true);
    } else {
      const cachedPosts = getAdminCachedData<PostCardData[]>("posts");
      if (cachedPosts) {
        setPostsList(cachedPosts);
        setHasLoadedPosts(true);
      }
    }

    const token = getAdminToken();
    if (!token) {
      router.replace("/admin/login");
    } else {
      fetchPosts();
    }
  }, [router]);

  // Open Edit Modal
  const handleEditClick = (post: PostCardData) => {
    setEditingPostId(post.id);
    setSendEmailNotification(false);
    setPostTitle(post.title || "");
    setPostContent(post.content || "");
    setPostCategory(post.category || "Announcement");
    setPostScheduleDate(post.scheduleDate || "");
    setPostScheduleTime(post.scheduleTime || "");
    setPostLocation(post.location || "");
    setPostLanguage(post.language || "English");
    setPostAuthor(post.authorName || "Admin Office");

    // Video
    setPostVideoUrl(post.videoUrl || "");
    setVideoFileName(post.videoFileName || (post.videoUrl ? "Attached Video" : ""));

    // Multiple Images
    if (post.images && post.images.length > 0) {
      setPostImages(post.images);
      setImageFileNames(post.images.map((_, i) => `Image ${i + 1}`));
    } else if (post.imageUrl) {
      setPostImages([post.imageUrl]);
      setImageFileNames(["Cover Image"]);
    } else {
      setPostImages([]);
      setImageFileNames([]);
    }

    setIsCreateModalOpen(true);
  };

  // Delete Post with confirmation and database sync
  // Trigger Delete Confirmation Modal
  const handleDeleteClick = (post: PostCardData) => {
    setPostToDelete(post);
  };

  // Perform post deletion after user confirms in the modal
  const handleConfirmDeletePost = async () => {
    if (!postToDelete) return;
    setIsDeletingPost(true);
    try {
      await adminApi.deletePost(postToDelete.id);
      setPostsList((prev) => {
        const updated = prev.filter((p) => p.id !== postToDelete.id);
        cachedPostsList = updated;
        return updated;
      });
      if (selectedPost?.id === postToDelete.id) {
        setSelectedPost(null);
      }
      setPostToDelete(null);
    } catch (err: any) {
      alert("Failed to delete post: " + (err.message || "Server error"));
    } finally {
      setIsDeletingPost(false);
    }
  };

  // Search filter
  const filteredPosts = useMemo(() => {
    return postsList.filter((post) => {
      const q = searchTerm.toLowerCase();
      return (
        post.title.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q) ||
        (post.category && post.category.toLowerCase().includes(q)) ||
        (post.location && post.location.toLowerCase().includes(q)) ||
        (post.language && post.language.toLowerCase().includes(q)) ||
        (post.authorName && post.authorName.toLowerCase().includes(q))
      );
    });
  }, [postsList, searchTerm]);

  const resetForm = () => {
    for (const url of files.current.keys()) URL.revokeObjectURL(url);
    files.current.clear();
    setSendEmailNotification(true);
    setPostTitle("");
    setPostContent("");
    setPostCategory("Announcement");
    setPostScheduleDate("");
    setPostScheduleTime("");
    setPostLocation("");
    setPostLanguage("English");
    setPostAuthor("Admin Office");
    setPostVideoUrl("");
    setVideoFileName("");
    setPostImages([]);
    setImageFileNames([]);
    setEditingPostId(null);
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) {
      alert("Please provide both a post title and description/content.");
      return;
    }

    setIsSubmitting(true);

    try {
      const images = [];
      for (const url of postImages) images.push(await mediaKey(url));

      const payload = {
        title: postTitle.trim(),
        content: postContent.trim(),
        category: postCategory.trim(),
        authorName: postAuthor.trim() || "Foundation Admin",
        videoUrl: postVideoUrl ? await mediaKey(postVideoUrl) : undefined,
        sendEmailNotification,
        videoFileName: videoFileName || undefined,
        images,
      };

      if (editingPostId) {
        // Edit existing post in database
        const res = await adminApi.updatePost(editingPostId, payload);
        if (res.success) {
          await fetchPosts();
          alert(res.message || "Post saved.");
        } else {
          alert(res.message || "Failed to update post in database");
          setIsSubmitting(false);
          return;
        }
      } else {
        // Create new post in database
        const res = await adminApi.createPost(payload);
        if (res.success) {
          await fetchPosts();
          alert(res.message || "Post saved.");
        } else {
          alert(res.message || "Failed to save post to database");
          setIsSubmitting(false);
          return;
        }
      }

      setIsCreateModalOpen(false);
      resetForm();
    } catch (err: any) {
      alert("Error saving post to database: " + (err.message || "Server error"));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-black font-primary flex">
      {/* 1. Yellow & White Sidebar */}
      <AdminSidebar
        activeTab="posts"
        onSignOutClick={() => setIsSignOutModalOpen(true)}
      />

      {/* 2. Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-white">
        <main className="w-full px-4 sm:px-6 lg:px-10 py-8 space-y-8 flex-1">
          {/* Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-heading font-bold text-2xl sm:text-3xl text-black tracking-tight">
                Community Posts
              </h1>
              <p className="font-primary text-xs sm:text-sm text-black mt-1">
                Publish foundation announcements, stories, news, and community discussions.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-xs font-heading font-bold text-black bg-brand hover:brightness-95 transition cursor-pointer border border-brand"
              >
                <PlusIcon className="w-4 h-4 stroke-[2.5]" />
                <span>Create Post</span>
              </button>
            </div>
          </div>

          {/* Search & Counter Bar */}
          <div className="bg-white border border-black/15 rounded-lg p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-96">
              <MagnifyingGlassIcon className="w-4 h-4 text-black/65 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search posts by title, author, or content..."
                className="w-full pl-9 pr-3.5 py-2 text-xs rounded-md border border-black/15 bg-black/5 text-black placeholder:text-black/65 focus:outline-none focus:border-brand focus:bg-white transition"
              />
            </div>
          </div>

          {/* Posts Grid Layout - Instant rendering */}
          {!hasLoadedPosts && postsList.length === 0 ? (
            <div className="bg-white border border-black/15 rounded-xl p-16 text-center text-black/65">
              <div className="w-7 h-7 mx-auto mb-3 rounded-full border-2 border-black/15 border-t-black animate-spin" />
              <p className="text-base font-bold text-black">Loading posts...</p>
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="bg-white border border-black/15 rounded-xl p-16 text-center text-black/65">
              <ChatBubbleLeftRightIcon className="w-12 h-12 mx-auto mb-3 text-black/65 stroke-1" />
              <p className="text-base font-bold text-black">No Posts Published Yet</p>
              <p className="text-xs text-black/65 mt-1 max-w-sm mx-auto">
                Keep alumni, scholars, and volunteers informed. Click "Create Post" to publish your first announcement.
              </p>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(true)}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-md text-xs font-heading font-bold text-black bg-brand hover:brightness-95 transition cursor-pointer border border-brand"
              >
                <PlusIcon className="w-4 h-4 stroke-[2.5]" />
                <span>Create Post</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredPosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onReadMore={(p) => setSelectedPost(p)}
                  onEdit={handleEditClick}
                  onDelete={handleDeleteClick}
                />
              ))}
            </div>
          )}
        </main>
      </div>

      {/* CREATE / EDIT POST MODAL POPUP */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm !m-0 p-4">
          <div className="bg-white rounded-xl border border-black/15 shadow-sm max-w-2xl w-full p-5 sm:p-6 space-y-4 animate-in fade-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-black/15">
              <div>
                <h3 className="font-heading font-bold text-base text-black">
                  {editingPostId ? "Edit Post" : "Create New Post"}
                </h3>
                <p className="text-[11px] text-black/65">
                  Publish updates and media to students and alumni
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (isSubmitting) return;
                  setIsCreateModalOpen(false);
                  resetForm();
                }}
                className="text-black/65 hover:text-black cursor-pointer font-bold text-sm p-1 rounded-lg hover:bg-black/5 transition"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSavePost}><fieldset disabled={isSubmitting} className="space-y-3.5">
              {/* 1 & 2. Post Title + Category (side by side) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-heading font-bold text-black mb-1">
                    Post Title <span className="text-black/65">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    placeholder="e.g. Annual Education Orientation Day 2026"
                    className="w-full px-3 py-2 rounded-md border border-black/15 bg-white text-xs text-black placeholder:text-black/65 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-heading font-bold text-black mb-1">
                    Category <span className="text-black/65">*</span>
                  </label>
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-black/15 bg-white text-xs text-black focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition"
                  >
                    <option value="Announcement">Announcement</option>
                    <option value="Alumni Story">Alumni Story</option>
                    <option value="Education Support">Education Support</option>
                    <option value="Placement & Careers">Placement & Careers</option>
                    <option value="Celebration">Celebration</option>
                    <option value="General">General</option>
                  </select>
                </div>
              </div>

              {/* 3. Post Description / Content */}
              <div>
                <label className="block text-xs font-heading font-bold text-black mb-1">
                  Post Description / Content <span className="text-black/65">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Write details of the announcement or message..."
                  className="w-full px-3 py-2 rounded-md border border-black/15 bg-white text-xs text-black placeholder:text-black/65 focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 transition resize-none"
                />
              </div>

              {/* 4. Video & Images side by side (compact, no scroll) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Upload Video */}
                <div>
                  <label className="block text-xs font-heading font-bold text-black mb-1">
                    Video <span className="text-black/65 font-normal">(MP4/WebM, optional)</span>
                  </label>
                  {!postVideoUrl ? (
                    <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-black/15 hover:border-brand rounded-lg bg-black/5 hover:bg-brand/15 transition cursor-pointer group">
                      <VideoCameraIcon className="w-5 h-5 text-black/65 group-hover:text-black mb-1" />
                      <p className="text-[11px] font-heading font-bold text-black">Click to upload video</p>
                      <p className="text-[10px] text-black/60">Up to 50MB</p>
                      <input
                        type="file"
                        accept="video/mp4,video/webm"
                        onChange={handleVideoFileChange}
                        className="hidden"
                      />
                    </label>
                  ) : (
                    <div className="rounded-lg border border-brand/60 bg-brand/15 p-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <VideoCameraIcon className="w-4 h-4 text-black shrink-0" />
                        <p className="text-xs font-bold text-black truncate">
                          {videoFileName || "Selected Video"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleRemoveVideo}
                        className="p-1 text-black/65 hover:text-black rounded-md transition cursor-pointer"
                        title="Remove Video"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Upload Images */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-heading font-bold text-black">
                      Images <span className="text-black/65 font-normal">(optional)</span>
                    </label>
                    {postImages.length > 0 && (
                      <span className="text-[10px] font-bold text-black bg-brand/20 px-1.5 py-0.5 rounded">
                        {postImages.length} selected
                      </span>
                    )}
                  </div>
                  <label className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-black/15 hover:border-brand rounded-lg bg-black/5 hover:bg-brand/15 transition cursor-pointer group">
                    <PhotoIcon className="w-5 h-5 text-black/65 group-hover:text-black mb-1" />
                    <p className="text-[11px] font-heading font-bold text-black">Click to add images</p>
                    <p className="text-[10px] text-black/60">PNG, JPG, WEBP up to 10MB</p>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handleMultipleImagesChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Compact Image Previews */}
              {postImages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {postImages.map((imgSrc, index) => (
                    <div
                      key={index}
                      className="group relative h-14 w-16 rounded-md overflow-hidden border border-black/15 bg-black/5"
                    >
                      <img
                        src={imgSrc}
                        alt={`Uploaded preview ${index + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveSingleImage(index)}
                        className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition flex items-center justify-center text-white cursor-pointer"
                        title="Delete this image"
                      >
                        <TrashIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Email Notification Toggle */}
              <div className="flex items-center justify-between gap-3 rounded-lg border border-black/15 bg-black/[0.02] px-3.5 py-2.5">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-black">
                    Email Notification
                  </p>
                  <p className="text-[11px] text-black/65">
                    Send this post to all students, alumni, and admins
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={sendEmailNotification}
                  onClick={() => setSendEmailNotification((v) => !v)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    sendEmailNotification ? "bg-brand" : "bg-black/20"
                  }`}
                >
                  <span
                    className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                      sendEmailNotification ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Modal Buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-black/15">
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-xs font-heading font-bold text-black hover:bg-black/5 rounded-md transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 text-xs font-heading font-bold text-black bg-brand hover:brightness-95 rounded-md transition cursor-pointer border border-brand"
                >
                  {isSubmitting
                    ? editingPostId
                      ? "Saving..."
                      : "Publishing..."
                    : editingPostId
                    ? "Update Post"
                    : "Publish Post"}
                </button>
              </div>
            </fieldset></form>
          </div>
        </div>
      )}

      {/* VIEW POST DETAILS MODAL */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center  bg-black/45 backdrop-blur-sm !m-0 p-4">
          <div className="bg-white rounded-xl border border-black/15 shadow-sm max-w-lg w-full p-6 sm:p-7 space-y-4 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-black/15">
              <span className="text-xs font-heading font-bold text-black bg-brand/15 px-2.5 py-1 rounded-md border border-brand/60">
                {selectedPost.category || "Post"}
              </span>
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="text-black/65 hover:text-black cursor-pointer font-bold text-sm p-1 rounded-lg hover:bg-black/5 transition"
              >
                <XMarkIcon className="w-5 h-5" />
              </button>
            </div>

            {/* Category Badge */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-heading font-bold text-black bg-brand/15 px-2.5 py-1 rounded-md border border-brand/60">
                {selectedPost.category || "Post"}
              </span>
            </div>

            {/* Video Player if uploaded */}
            {selectedPost.videoUrl && (
              <div className="w-full rounded-lg overflow-hidden bg-black/90 border border-black/15">
                <video
                  src={selectedPost.videoUrl}
                  controls
                  className="w-full max-h-64 object-contain"
                >
                  Your browser does not support the video tag.
                </video>
              </div>
            )}

            {/* Multiple Images Gallery / Primary Image */}
            {selectedPost.images && selectedPost.images.length > 0 ? (
              <div className="space-y-2">
                <div className="relative w-full h-56 rounded-lg overflow-hidden bg-black/5 border border-black/15">
                  <img
                    src={selectedPost.images[0]}
                    alt={selectedPost.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                {selectedPost.images.length > 1 && (
                  <div className="grid grid-cols-4 gap-2">
                    {selectedPost.images.slice(1).map((img, i) => (
                      <div key={i} className="relative h-16 rounded-md overflow-hidden bg-black/5 border border-black/15">
                        <img src={img} alt={`Gallery ${i + 1}`} className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : selectedPost.imageUrl ? (
              <div className="relative w-full h-52 rounded-lg overflow-hidden bg-black/5 border border-black/15">
                <img
                  src={selectedPost.imageUrl}
                  alt={selectedPost.title}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : null}

            <h2 className="font-heading font-bold text-xl text-black leading-snug">
              {selectedPost.title}
            </h2>

            {/* Schedule, Location & Author Meta */}
            <div className="space-y-2 pb-3 border-b border-black/15 text-xs text-black">
              <div className="flex flex-wrap items-center gap-3">
                {selectedPost.scheduleDate && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-black bg-brand/15 px-2 py-0.5 rounded-md">
                    <CalendarIcon className="w-3.5 h-3.5 text-black/65 shrink-0" />
                    <span>{selectedPost.scheduleDate} {selectedPost.scheduleTime ? `@ ${selectedPost.scheduleTime}` : ""}</span>
                  </span>
                )}
                {selectedPost.location && (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-black bg-brand/15 px-2 py-0.5 rounded-md">
                    <MapPinIcon className="w-3.5 h-3.5 text-black/65 shrink-0" />
                    <span>{selectedPost.location}</span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-3 text-black/65 text-[11px]">
                <span>By {selectedPost.authorName || "Foundation Admin"}</span>
                <span>•</span>
                <span>Created {selectedPost.createdAt}</span>
              </div>
            </div>

            <p className="text-xs text-black leading-relaxed whitespace-pre-line">
              {selectedPost.content}
            </p>

            <div className="pt-3 border-t border-black/15 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPost(null)}
                className="px-5 py-2 text-xs font-heading font-bold text-black bg-brand hover:brightness-95 rounded-md transition cursor-pointer border border-brand"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Post Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!postToDelete}
        onClose={() => setPostToDelete(null)}
        onConfirm={handleConfirmDeletePost}
        title="Delete Community Post"
        itemName={postToDelete?.title}
        description="Are you sure you want to delete this post? It will be permanently removed from the database and all images/videos will be deleted from your AWS S3 bucket."
        confirmButtonText="Delete Post"
        isDeleting={isDeletingPost}
      />

      {/* Sign Out Modal */}
      <SignOutModal
        isOpen={isSignOutModalOpen}
        onClose={() => setIsSignOutModalOpen(false)}
      />
    </div>
  );
}
