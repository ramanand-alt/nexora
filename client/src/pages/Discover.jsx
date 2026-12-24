import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, MessageSquare, Plus, Image as ImageIcon,
  MessageCircle, Share, Bookmark, CheckCircle2, Search, X,
  Home, Users, UserPlus, Send, Flame, Camera, Minimize2,
  Bold, Italic, Underline, List, ListOrdered, Link as LinkIcon, Heading2, Quote
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import PostCard from '../components/PostCard';
import PostComments from '../components/PostComments';
import StoryViewer from '../components/messages/StoryViewer';
import StoryGallerySheet from '../components/stories/StoryGallerySheet';
import RichTextContent from '../components/RichTextContent';
import { getRichTextPlainText } from '../lib/richText';
import { profileUrl } from '../lib/profileUrl';
// import UnifiedSearchResults from '../components/search/UnifiedSearchResults';

const fadeInUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } } };
const staggerContainer = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.1 } } };

const isVisibleInDiscover = (post) => {
  if (!post) return false;
  if (post.visibility === 'private') return false;
  if (!post.visibility) return true;
  return post.visibility === 'public';
};

const getUserAvatar = (userOrName, bgColor = '003B99') => {
  if (userOrName && typeof userOrName === 'object') {
    const candidate =
      userOrName.profileImageUrl ||
      userOrName.avatar ||
      userOrName.avatarUrl ||
      userOrName.profilePictureUrl ||
      userOrName.profilePicture;
    if (candidate && typeof candidate === 'string' && candidate.trim() !== '') {
      return candidate;
    }
    return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userOrName.name || 'User')}&backgroundColor=${bgColor}`;
  }
  return `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(userOrName || 'User')}&backgroundColor=${bgColor}`;
};

export default function Discover() {
  const { user, isGuest, token } = useAuth();
  const navigate = useNavigate();
  const commentInputRef = useRef(null);
  const editorRef = useRef(null);
  const storyFileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('For You');

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Feed
  const [posts, setPosts] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [stories, setStories] = useState([]);

  const [newPostContent, setNewPostContent] = useState('');
  const [files, setFiles] = useState([]);
  const [mediaPreviews, setMediaPreviews] = useState([]);
  const [showPostEditor, setShowPostEditor] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [isFetchingPosts, setIsFetchingPosts] = useState(false);

  const [postVisibility, setPostVisibility] = useState('public');

  const [commentText, setCommentText] = useState('');
  const [isLiking, setIsLiking] = useState({});
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [postActionErrors, setPostActionErrors] = useState({});
  const likingPostIds = useRef(new Set());
  const commentSubmissionInProgress = useRef(false);
  const [expandedPosts, setExpandedPosts] = useState({});

  const [showStoryModal, setShowStoryModal] = useState(false);
  const [storyFile, setStoryFile] = useState(null);
  const [storyPreview, setStoryPreview] = useState(null);
  const [storyFileType, setStoryFileType] = useState(null);
  const [storyVisibility, setStoryVisibility] = useState('public');
  const [storyGalleryItems, setStoryGalleryItems] = useState([]);
  const [uploadingStory, setUploadingStory] = useState(false);
  const [storyAuthorId, setStoryAuthorId] = useState(null);

  const [selectedPost, setSelectedPost] = useState(null);

  // Scroll-hide state for header + sticky search/tabs
  const [hideHeader, setHideHeader] = useState(false);
  const lastScrollY = useRef(0);

  const userName = user?.name || 'User';
  const userAvatar = getUserAvatar(user);

  useEffect(() => {
    if (token) {
      api.getSuggestions(token).then(setSuggestions).catch(console.error);
      api.getStories(token).then(setStories).catch(console.error);
    }
  }, [token]);

  useEffect(() => {
    const fetchPosts = async () => {
      setIsFetchingPosts(true);
      try {
        const tabParam = activeTab === 'For You' ? 'foryou' : activeTab.toLowerCase();
        const fetchedPosts = await api.getPosts(token, tabParam);
        const safePosts = (Array.isArray(fetchedPosts) ? fetchedPosts : []).filter(isVisibleInDiscover);
        setPosts(safePosts);
      } catch (err) {
        console.error('Failed to fetch posts:', err);
        setPosts([]);
      } finally {
        setIsFetchingPosts(false);
      }
    };
    fetchPosts();
  }, [activeTab, token]);

  // Scroll listener: hide header on scroll down, show on scroll up
  useEffect(() => {
    const THRESHOLD = 60;
    const HYSTERESIS = 20;
    let ticking = false;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const currentY = window.scrollY;

        if (!hideHeader && currentY > 100 && currentY - lastScrollY.current > THRESHOLD) {
          setHideHeader(true);
        } else if (hideHeader && lastScrollY.current - currentY > HYSTERESIS) {
          setHideHeader(false);
        }

        lastScrollY.current = currentY;
        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [hideHeader]);

  const handleSearch = async (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.trim().length > 0 && token) {
      setIsSearching(true);
      try {
        const res = await api.searchUsers(query, token);
        setSearchResults(res.users || []);
      } catch (err) { console.error(err); } finally { setIsSearching(false); }
    } else {
      setSearchResults([]);
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setMediaPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);

  const handleStoryFileChange = (e) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected) return;

    const isImage = selected.type.startsWith('image/');
    const isVideo = selected.type.startsWith('video/');

    if (!isImage && !isVideo) {
      alert('Please select an image or video only.');
      return;
    }
    if (selected.size > 50 * 1024 * 1024) {
      const sizeMb = (selected.size / 1024 / 1024).toFixed(1);
      alert(`File is too large (${sizeMb} MB). Maximum is 50 MB.`);
      return;
    }

    if (storyPreview) URL.revokeObjectURL(storyPreview);

    setStoryFile(selected);
    setStoryFileType(isImage ? 'image' : 'video');
    setStoryPreview(URL.createObjectURL(selected));
  };

  useEffect(() => {
    return () => {
      if (storyPreview) URL.revokeObjectURL(storyPreview);
    };
  }, [storyPreview]);

  const resetStoryModal = () => {
    if (storyPreview) URL.revokeObjectURL(storyPreview);
    setStoryFile(null);
    setStoryPreview(null);
    setStoryFileType(null);
    setStoryVisibility('public');
    setShowStoryModal(false);
  };

  const openStoryPicker = () => {
    if (isGuest) {
      navigate('/login', { state: { from: '/discover' } });
      return;
    }
    storyFileInputRef.current?.click();
  };

  const handleStoryFiles = (event) => {
    const selected = Array.from(event?.target?.files || []);
    if (event?.target) event.target.value = '';
    if (selected.length === 0) return;
    const items = selected
      .filter((file) => file.type.startsWith('image/') || file.type.startsWith('video/'))
      .map((file) => ({
        file,
        url: URL.createObjectURL(file),
        type: file.type.startsWith('video/') ? 'video' : 'photo',
      }));
    if (items.length === 0) {
      alert('Please select image or video files.');
      return;
    }
    setStoryGalleryItems(items);
  };

  const handlePostImageChange = (event) => {
    const selected = Array.from(event.target.files || []);
    event.target.value = '';
    if (selected.length === 0) return;
    const imagesOnly = selected.filter((file) => file.type.startsWith('image/'));
    if (imagesOnly.length !== selected.length) {
      alert('Only image files are allowed.');
    }
    if (imagesOnly.length === 0) return;
    const next = [...files, ...imagesOnly].slice(0, 5);
    if (next.length < files.length + imagesOnly.length) {
      alert('You can attach up to 5 images per post.');
    }
    setFiles(next);
  };

  const removeFile = (index) => {
    setFiles((previous) => previous.filter((_, i) => i !== index));
  };

  const formatText = (command, value = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
    setNewPostContent(editorRef.current.innerHTML);
  };

  const insertPostLink = () => {
    const enteredUrl = window.prompt('Enter the link URL:');
    if (!enteredUrl) return;
    try {
      const parsedUrl = new URL(enteredUrl);
      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        alert('Please enter a valid http or https URL.');
        return;
      }
      formatText('createLink', parsedUrl.href);
    } catch { alert('Please enter a valid URL.'); }
  };

  const handleCreatePost = async () => {
    const editorHtml = editorRef.current?.innerHTML || newPostContent || '';
    const plainText = editorRef.current?.innerText?.trim() || '';
    if (!plainText && files.length === 0) {
      alert('Please write something or attach at least one photo.');
      return;
    }

    setIsPosting(true);
    try {
      const mediaUrls = [];
      for (const file of files) {
        mediaUrls.push(await api.uploadPostMedia(file, 'image', token));
      }
      const createdPost = await api.createPost({
        content: plainText ? editorHtml : '',
        visibility: postVisibility,
        mediaUrls,
      }, token);
      if (isVisibleInDiscover(createdPost)) {
        setPosts(prevPosts => [createdPost, ...prevPosts]);
      }
      setNewPostContent('');
      setFiles([]);
      setPostVisibility('public');
      setShowPostEditor(false);
      if (editorRef.current) editorRef.current.innerHTML = '';
    } catch (err) {
      console.error('Failed to create post:', err);
      alert('Failed to create post. Please try again.');
    } finally {
      setIsPosting(false);
    }
  };

  const handleFollowSuggestion = async (id) => {
    try {
      await api.toggleFollow(id, token);
      setSuggestions(suggestions.filter(s => s._id !== id));
    } catch (err) { alert("Error following user"); }
  };

  const handleStoryUpload = async (e) => {
    e.preventDefault();
    if (!storyFile) return;
    if (storyFile.size > 50 * 1024 * 1024) {
      const sizeMb = (storyFile.size / 1024 / 1024).toFixed(1);
      alert(`File is too large (${sizeMb} MB). Maximum is 50 MB.`);
      return;
    }
    setUploadingStory(true);
    try {
      const newStory = await api.uploadStoryMedia(storyFile, storyFileType, token, storyVisibility);
      const enriched = {
        ...newStory,
        author: newStory.author && typeof newStory.author === 'object'
          ? { ...newStory.author, profileImageUrl: newStory.author.profileImageUrl || user.profileImageUrl }
          : { ...user, _id: user.id || user._id },
      };
      setStories([enriched, ...stories]);
      resetStoryModal();
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to upload story');
    } finally { setUploadingStory(false); }
  };

  const handleLike = async (postId) => {
    if (likingPostIds.current.has(postId)) return;

    likingPostIds.current.add(postId);
    setIsLiking(prev => ({ ...prev, [postId]: true }));
    setPostActionErrors(prev => ({ ...prev, [postId]: '' }));
    try {
      const res = await api.toggleLike(postId, token);
      const updateLikes = post => {
        const likes = post.likes || [];
        return {
          ...post,
          likes: res.isLiked
            ? (likes.includes(user.id) ? likes : [...likes, user.id])
            : likes.filter(id => id !== user.id),
        };
      };
      setPosts(prev => prev.map(post => post._id === postId ? updateLikes(post) : post));
      setSelectedPost(prev => prev?._id === postId ? updateLikes(prev) : prev);
    } catch (err) {
      console.error('Failed to like post:', err);
      setPostActionErrors(prev => ({ ...prev, [postId]: 'Could not update your like. Please try again.' }));
    } finally {
      likingPostIds.current.delete(postId);
      setIsLiking(prev => ({ ...prev, [postId]: false }));
    }
  };

  const handleShare = async (postId, index, isModal = false) => {
    try {
      const res = await api.sharePost(postId, token);
      if (isModal) { setSelectedPost(prev => ({ ...prev, shares: res.sharesCount })); }
      else {
        const updatedPosts = [...posts];
        updatedPosts[index].shares = res.sharesCount;
        setPosts(updatedPosts);
      }
      navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
      alert('Post link copied to clipboard!');
    } catch (err) { console.error(err); }
  };

  const handleSave = async (postId, index, isModal = false) => {
    try {
      const res = await api.toggleSave(postId, token);
      if (isModal) {
        setSelectedPost(prev => ({ ...prev, saves: res.isSaved ? [...(prev.saves || []), user.id] : prev.saves.filter(id => id !== user.id) }));
      } else {
        const updatedPosts = [...posts];
        updatedPosts[index].saves = res.isSaved ? [...(updatedPosts[index].saves || []), user.id] : updatedPosts[index].saves.filter(id => id !== user.id);
        setPosts(updatedPosts);
      }
    } catch (err) { console.error(err); }
  };

  const submitComment = async (postId) => {
    const text = commentText.trim();
    if (!text || commentSubmissionInProgress.current) return;
    commentSubmissionInProgress.current = true;
    setIsSubmittingComment(true);
    setPostActionErrors(prev => ({ ...prev, [postId]: '' }));
    try {
      const res = await api.addComment(postId, text, token);
      const appendComment = post => ({ ...post, comments: [...(post.comments || []), res.comment] });
      setPosts(prev => prev.map(post => post._id === postId ? appendComment(post) : post));
      setSelectedPost(prev => prev?._id === postId ? appendComment(prev) : prev);
      setCommentText('');
    } catch (err) {
      console.error('Failed to submit comment:', err);
      setPostActionErrors(prev => ({ ...prev, [postId]: 'Could not post your comment. Please try again.' }));
    } finally {
      commentSubmissionInProgress.current = false;
      setIsSubmittingComment(false);
    }
  };

  const openPostModal = (post, focusComment = false) => {
    setSelectedPost(post);
    if (focusComment) { setTimeout(() => { if (commentInputRef.current) commentInputRef.current.focus(); }, 300); }
  };

  const handlePostUpdate = (updated) => {
    const mergeUpdate = (post) =>
      post._id === updated._id ? { ...post, ...updated } : post;
    setPosts((prev) => prev.map(mergeUpdate));
    setSelectedPost((prev) => (prev?._id === updated._id ? mergeUpdate(prev) : prev));
  };

  const handlePostDelete = (postId) => {
    setPosts((prev) => prev.filter((post) => String(post._id) !== String(postId)));
    setSelectedPost((prev) =>
      prev && String(prev._id) === String(postId) ? null : prev
    );
  };

  const renderContent = (post, isModal = false) => {
    const words = getRichTextPlainText(post?.content).trim().split(/\s+/).filter(Boolean);
    const isExpanded = expandedPosts[post._id];

    if (words.length <= 25 || isExpanded || isModal) {
      return (
        <RichTextContent html={post?.content} className={`text-sm text-gray-800 leading-relaxed mb-2 break-words ${isModal ? 'text-base' : ''}`} />
      );
    }
    return (
      <div className="text-sm text-gray-800 leading-relaxed mb-2">
        <RichTextContent html={post?.content} className="line-clamp-5 break-words" />
        <button onClick={() => setExpandedPosts({ ...expandedPosts, [post._id]: true })} className="text-[#00A3FF] font-bold hover:underline">Read More</button>
      </div>
    );
  };

  const storyGroups = stories;

  return (
    <div className="min-h-screen bg-[#F4F7FE] pb-24 font-sans">

      {/* HEADER — sticky, hides via transform (no layout shift) */}
      <div
        className={`sticky top-0 z-30 transition-transform duration-300 ease-out will-change-transform ${
          hideHeader ? '-translate-y-full' : 'translate-y-0'
        }`}
      >
        <div className="bg-gradient-to-br from-[#031A4A] via-[#0A1C4F] to-[#0055FF] rounded-b-[40px] pt-12 pb-4 px-5 relative overflow-hidden shadow-lg">
          <div className="max-w-6xl mx-auto relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <img src="/logo.png" alt="Nexora" className="w-10 h-10 rounded-full border border-white/30 bg-white object-contain p-0.5 shadow-md" />
              <div className="flex flex-col">
                <span className="text-white font-extrabold text-xl tracking-[0.1em] leading-none">NEXORA</span>
                <span className="text-[#00A3FF] text-[8px] tracking-[0.3em] font-semibold uppercase mt-1">by Riseup-Tech</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/search')}
                className="relative w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm hover:bg-white/20 transition"
                title="Search"
                aria-label="Search"
              >
                <Search size={16} className="text-white" />
              </button>
              <button onClick={() => navigate('/activities?tab=notifications')} className="relative w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm hover:bg-white/20 transition">
                <Bell size={16} className="text-white" />
                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-[#031A4A]" />
              </button>
              <button
                onClick={() => navigate('/messages')}
                className="w-9 h-9 rounded-full bg-white/10 border border-white/20 flex items-center justify-center backdrop-blur-sm hover:bg-white/20 transition"
                title="Messages"
              >
                <MessageSquare size={16} className="text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 lg:px-8 -mt-4 relative z-20">

        {isGuest && (
          <div className="mb-4 rounded-2xl bg-gradient-to-r from-[#031A4A] to-[#0055FF] px-4 py-3 text-white flex items-center justify-between gap-3 shadow-lg">
            <p className="text-sm font-medium">Previewing Nexora as a guest. Browsing is free; log in to interact.</p>
            <button
              type="button"
              onClick={() => navigate('/login', { state: { from: '/discover' } })}
              className="shrink-0 rounded-lg bg-white px-3 py-2 text-xs font-bold text-[#031A4A]"
            >
              Log In
            </button>
          </div>
        )}

        {/* STICKY SEARCH + TABS — pins below the header, then moves to top */}
        <div
          className={`sticky z-40 -mx-4 lg:-mx-8 px-4 lg:px-8 pt-4 pb-3 bg-[#F4F7FE]/95 backdrop-blur-md transition-all duration-300 ease-out ${
            hideHeader ? 'top-0' : 'top-[150px] lg:top-[180px]'
          }`}
        >
          {/* <UnifiedSearchResults /> */}

          <div className="bg-white rounded-full p-1.5 flex justify-between items-center shadow-sm border border-gray-100">
            {['For You', 'Following', 'Trending'].map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setActiveTab(tab);
                  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
                }}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-all ${activeTab === tab ? 'bg-[#00A3FF] text-white shadow-md' : 'text-gray-500 hover:bg-gray-50'}`}
              >
                {tab === 'For You' && <Home size={14} />} {tab === 'Following' && <Users size={14} />} {tab === 'Trending' && <Flame size={14} />} {tab}
              </button>
            ))}
          </div>
        </div>

        {/* STORIES */}
        <motion.div initial="hidden" animate="visible" variants={staggerContainer} className="flex gap-3 overflow-x-auto hide-scrollbar mb-6 pb-2">
          <motion.div variants={fadeInUp} onClick={openStoryPicker} className="flex flex-col items-center min-w-[80px] cursor-pointer">
            <div className="relative w-20 h-24 rounded-2xl overflow-hidden border-2 border-white bg-[#031A4A] shadow-sm flex items-center justify-center">
              <img src={userAvatar} className="absolute inset-0 w-full h-full object-cover opacity-50" alt="Your avatar" />
              <Plus size={24} className="text-white relative z-10" />
            </div>
            <span className="text-[10px] font-bold text-gray-700 mt-1.5">Create Story</span>
          </motion.div>
          <input
            ref={storyFileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={handleStoryFiles}
          />

          {storyGroups.map((group) => (
            <motion.div variants={fadeInUp} key={group.authorId} onClick={() => setStoryAuthorId(group.authorId)} className="flex flex-col items-center min-w-[80px] cursor-pointer">
              <div className="relative w-20 h-24 rounded-2xl overflow-hidden border-2 border-[#00A3FF] bg-gray-200 shadow-sm">
                <img src={getUserAvatar(group.author)} alt="story avatar" className="w-full h-full object-cover opacity-90" />
              </div>
              <span className="text-[10px] font-bold text-gray-700 mt-1.5 truncate w-20 text-center">{(typeof group.author?.name === 'string' && group.author.name.trim().split(/\s+/)[0]) || 'User'}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* CREATE POST PROMPT */}
        {!isGuest && <motion.div variants={fadeInUp} initial="hidden" animate="visible" className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-6">
          <div className="flex gap-3 items-start">
            <img src={userAvatar} alt="User" className="w-10 h-10 rounded-full border border-gray-200 bg-blue-50 object-cover" />
            <button type="button" onClick={() => setShowPostEditor(true)} className="flex-1 min-h-[68px] bg-[#F4F7FE] rounded-xl p-4 text-left text-sm text-gray-500 hover:ring-2 hover:ring-[#00A3FF]/40 transition">Share your ideas, insights, and professional experiences...</button>
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
            <button type="button" onClick={() => setShowPostEditor(true)} className="text-blue-500 hover:bg-blue-50 p-2 rounded-full flex items-center gap-2 text-xs font-bold transition"><ImageIcon size={18} /> Photo</button>
            <button type="button" onClick={() => setShowPostEditor(true)} className="bg-[#00A3FF] text-white px-6 py-2 rounded-full text-sm font-bold flex items-center gap-2 hover:bg-blue-600 transition"><Send size={16} /> Create Post</button>
          </div>
        </motion.div>}

        {/* POST EDITOR MODAL */}
        <AnimatePresence>
          {showPostEditor && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isPosting) setShowPostEditor(false); }}>
              <motion.div initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20 }} className="bg-white w-full sm:max-w-2xl h-full sm:h-auto sm:max-h-[92vh] rounded-none sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden">
                <div className="p-4 border-b border-gray-100">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold text-gray-900">Create a post</h2>
                      <p className="text-xs text-gray-500 mt-1">Share your ideas, knowledge and experiences.</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleCreatePost}
                        disabled={isPosting || (!(editorRef.current?.innerText || '').trim() && files.length === 0)}
                        className="bg-[#00A3FF] hover:bg-blue-600 disabled:opacity-50 text-white px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition shadow-sm"
                      >
                        {isPosting ? 'Publishing...' : <><Send size={14} /> Post</>}
                      </button>
                      <button type="button" disabled={isPosting} onClick={() => setShowPostEditor(false)} className="p-2 rounded-full bg-gray-100 hover:bg-red-50 hover:text-red-500 transition disabled:opacity-50"><X size={20} /></button>
                    </div>
                  </div>
                </div>
                <div className="p-4 flex items-center gap-3">
                  <img src={userAvatar} alt="User" className="w-11 h-11 rounded-full border object-cover" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-sm text-gray-900">{userName}</h3>
                    <select
                      value={postVisibility}
                      onChange={(e) => setPostVisibility(e.target.value)}
                      className="mt-1 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1 text-[11px] font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-[#00A3FF] cursor-pointer"
                    >
                      <option value="public">Public</option>
                      <option value="companions">Companions</option>
                      <option value="private">Private</option>
                    </select>
                  </div>
                  <label className="cursor-pointer flex items-center gap-1.5 text-blue-500 hover:bg-blue-50 px-3 py-2 rounded-full text-xs font-bold transition">
                    <ImageIcon size={16} /> Photo{files.length > 0 ? ` (${files.length}/5)` : ''}
                    <input type="file" className="hidden" accept="image/*" multiple onChange={handlePostImageChange} />
                  </label>
                </div>
                <div className="px-3 py-2 border-y border-gray-100 bg-gray-50 flex flex-wrap items-center gap-1">
                  {[{ icon: Bold, command: 'bold', label: 'Bold' }, { icon: Italic, command: 'italic', label: 'Italic' }, { icon: Underline, command: 'underline', label: 'Underline' }, { icon: Heading2, command: 'formatBlock', value: 'H2', label: 'Heading' }, { icon: List, command: 'insertUnorderedList', label: 'Bulleted list' }, { icon: ListOrdered, command: 'insertOrderedList', label: 'Numbered list' }, { icon: Quote, command: 'formatBlock', value: 'BLOCKQUOTE', label: 'Quote' }].map((tool) => {
                    const ToolIcon = tool.icon;
                    return (<button key={tool.label} type="button" title={tool.label} onMouseDown={(event) => event.preventDefault()} onClick={() => formatText(tool.command, tool.value || null)} className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition"><ToolIcon size={17} /></button>);
                  })}
                  <button type="button" title="Insert link" onMouseDown={(event) => event.preventDefault()} onClick={insertPostLink} className="w-9 h-9 flex items-center justify-center rounded-lg text-gray-600 hover:bg-blue-100 hover:text-blue-600 transition"><LinkIcon size={17} /></button>
                </div>
                <div className="flex-1 min-h-0 overflow-y-auto p-4">
                  <div ref={editorRef} contentEditable suppressContentEditableWarning role="textbox" aria-label="Write your post" aria-multiline="true" onInput={(event) => setNewPostContent(event.currentTarget.innerHTML)} data-placeholder="Share your ideas, insights, and professional experiences..." className="post-editor min-h-[190px] outline-none text-sm text-gray-800 leading-relaxed break-words" />
                  {files.length > 0 && (
                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {mediaPreviews.map((url, index) => (
                        <div key={index} className="relative border border-gray-200 rounded-xl overflow-hidden bg-gray-50 aspect-square">
                          <img src={url} alt={`attachment ${index + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeFile(index)}
                            aria-label="Remove image"
                            className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-red-500 transition"
                          >
                            <X size={14} />
                          </button>
                          {index === 0 && (
                            <span className="absolute bottom-1.5 left-1.5 text-[10px] font-bold text-white bg-black/60 px-1.5 py-0.5 rounded">Cover</span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* FEED */}
        {isFetchingPosts ? (
          <div className="flex justify-center py-10"><div className="w-8 h-8 border-4 border-[#00A3FF] border-t-transparent rounded-full animate-spin"></div></div>
        ) : posts.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-gray-100 text-gray-500 font-medium text-sm">
            {activeTab === 'Following'
              ? 'No posts from your companions yet. Start following people to see their posts here.'
              : 'No public posts to show in this tab yet.'}
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post, index) => {
              if (!isVisibleInDiscover(post)) return null;

              return (
                <div key={post._id}>
                  <motion.div variants={fadeInUp} initial="hidden" animate="visible">
                    <PostCard
                      post={post}
                      currentUser={user}
                      token={token}
                      readOnly={isGuest}
                      onUpdate={handlePostUpdate}
                      onDelete={handlePostDelete}
                      onMediaClick={() => openPostModal(post)}
                    />
                  </motion.div>

                  {activeTab === 'Following' && (index + 1) % 10 === 0 && suggestions.length > 0 && (
                    <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 my-6">
                      <h3 className="text-sm font-bold text-gray-900 mb-3 flex items-center gap-2"><UserPlus size={16} className="text-[#00A3FF]" /> Companion Suggestions</h3>
                      <div className="flex gap-4 overflow-x-auto hide-scrollbar pb-2">
                        {suggestions.map((s) => (
                          <div key={s._id} className="flex flex-col items-center min-w-[80px]">
                            <img src={getUserAvatar(s)} className="w-14 h-14 rounded-full bg-gray-100 border-2 border-white shadow-sm cursor-pointer hover:opacity-80 transition object-cover" onClick={() => navigate(profileUrl(s))} alt={s.name} />
                            <span className="text-[11px] font-bold text-gray-800 mt-1 truncate w-20 text-center">{(typeof s.name === 'string' && s.name.trim().split(/\s+/)[0]) || 'User'}</span>
                            <button onClick={() => isGuest ? navigate('/login', { state: { from: '/discover' } }) : handleFollowSuggestion(s._id)} className="text-[10px] font-bold text-[#00A3FF] bg-blue-50 px-4 py-1 rounded-full hover:bg-blue-100 transition mt-1">Follow</button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {storyAuthorId && (
        <StoryViewer
          key={storyAuthorId}
          userId={storyAuthorId}
          token={token}
          allStories={stories}
          onSwitchAuthor={(nextUserId) => setStoryAuthorId(nextUserId)}
          onClose={() => {
            setStoryAuthorId(null);
            api.getStories(token).then(setStories).catch(console.error);
          }}
        />
      )}

      {/* POST IMAGE MODAL */}
      <AnimatePresence>
        {selectedPost && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/95 z-[100] flex flex-col md:flex-row overflow-hidden backdrop-blur-sm">
            <button onClick={() => setSelectedPost(null)} className="absolute top-4 right-4 md:top-6 md:right-6 z-50 bg-white text-gray-900 hover:bg-red-500 hover:text-white px-5 py-2.5 rounded-full font-bold flex items-center gap-2 transition shadow-[0_0_20px_rgba(255,255,255,0.3)]"><Minimize2 size={18} /> <span className="hidden md:inline">Close</span></button>
            {selectedPost.mediaUrl && (
              <div className="flex-1 flex items-center justify-center p-4 md:p-10 bg-black/50 h-[50vh] md:h-full relative">
                {selectedPost.mediaType === 'image' ? (
                  <img src={selectedPost.mediaUrl} alt="Post" className="max-h-full max-w-full object-contain shadow-2xl rounded-lg" />
                ) : selectedPost.mediaType === 'video' ? (
                  <video src={selectedPost.mediaUrl} controls className="max-h-full max-w-full shadow-2xl rounded-lg" />
                ) : (
                  <a
                    href={selectedPost.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-white px-5 py-3 text-sm font-bold text-gray-900"
                  >
                    Open attached document
                  </a>
                )}
              </div>
            )}
            <div className={`w-full ${selectedPost.mediaUrl ? 'md:w-[450px]' : 'md:flex-1 md:max-w-3xl md:mx-auto'} bg-white h-[50vh] md:h-full flex flex-col shadow-2xl`}>
              <div className="p-4 border-b border-gray-100 flex items-center gap-3">
                <img src={getUserAvatar(selectedPost.author)} className="w-10 h-10 rounded-full border border-gray-200 object-cover" alt={selectedPost.author.name} />
                <div><h3 className="text-sm font-bold text-gray-900 flex items-center gap-1">{selectedPost.author.name} <CheckCircle2 size={14} className="text-[#00A3FF]" /></h3><p className="text-[10px] text-gray-500">{new Date(selectedPost.createdAt).toLocaleDateString()}</p></div>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div className="pb-4 border-b border-gray-100">{renderContent(selectedPost, true)}</div>
                <PostComments
                  postId={selectedPost._id}
                  postAuthorId={selectedPost.author?._id || selectedPost.author}
                  comments={selectedPost.comments || []}
                  currentUser={user}
                  token={token}
                  readOnly={isGuest}
                  onCommentsChange={(nextComments) =>
                    handlePostUpdate({
                      _id: selectedPost._id,
                      comments: nextComments,
                    })
                  }
                />
              </div>
              <div className="border-t border-gray-100 p-3 bg-gray-50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex gap-4">
                    <button onClick={() => isGuest ? navigate('/login', { state: { from: '/discover' } }) : handleLike(selectedPost._id)} disabled={isLiking[selectedPost._id]} className={`flex items-center gap-1 text-sm font-bold transition disabled:opacity-50 ${selectedPost.likes?.includes(user.id) ? 'text-[#00A3FF]' : 'text-gray-600'}`}><Flame size={20} className={selectedPost.likes?.includes(user.id) ? 'fill-[#00A3FF]' : ''} /> {selectedPost.likes?.length || 0}</button>
                    <button className="flex items-center gap-1 text-sm font-bold text-gray-600"><MessageCircle size={20} /> {selectedPost.comments?.length || 0}</button>
                    <button onClick={() => isGuest ? navigate('/login', { state: { from: '/discover' } }) : handleShare(selectedPost._id, null, true)} className="flex items-center gap-1 text-sm font-bold text-gray-600"><Share size={20} /> {selectedPost.shares || 0}</button>
                  </div>
                  <button onClick={() => isGuest ? navigate('/login', { state: { from: '/discover' } }) : handleSave(selectedPost._id, null, true)} className={`transition ${selectedPost.saves?.includes(user.id) ? 'text-[#00A3FF]' : 'text-gray-400'}`}><Bookmark size={20} className={selectedPost.saves?.includes(user.id) ? 'fill-[#00A3FF]' : ''} /></button>
                </div>
                <div className="flex gap-2">
                  <input
                    ref={commentInputRef}
                    type="text"
                    placeholder={isGuest ? 'Log in to comment' : 'Add a comment...'}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    maxLength={1000}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!isSubmittingComment) submitComment(selectedPost._id);
                      }
                    }}
                    disabled={isSubmittingComment || isGuest}
                    className="flex-1 bg-white border border-gray-200 rounded-full px-4 py-2 text-sm outline-none focus:border-[#00A3FF] disabled:opacity-50"
                  />
                  <button onClick={() => submitComment(selectedPost._id)} disabled={isSubmittingComment || !commentText.trim()} className="text-[#00A3FF] font-bold px-2 disabled:opacity-50">
                    {isSubmittingComment ? 'Sending...' : 'Post'}
                  </button>
                </div>
                {postActionErrors[selectedPost._id] && <p role="alert" className="mt-2 text-xs text-red-600">{postActionErrors[selectedPost._id]}</p>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`.post-editor:empty::before { content: attr(data-placeholder); color: #9CA3AF; pointer-events: none; } .post-editor h2, .post-rich-content h2 { font-size: 1.25rem; font-weight: 700; margin: 0.5rem 0; } .post-editor ul, .post-rich-content ul { list-style: disc; padding-left: 1.5rem; } .post-editor ol, .post-rich-content ol { list-style: decimal; padding-left: 1.5rem; } .post-editor blockquote, .post-rich-content blockquote { border-left: 4px solid #60A5FA; padding-left: 0.75rem; margin: 0.5rem 0; color: #4B5563; } .post-rich-content a { color: #0284C7; text-decoration: underline; }`}</style>

      {/* STORY UPLOAD MODAL — with image/video preview */}
      {storyGalleryItems.length > 0 && (
        <StoryGallerySheet
          items={storyGalleryItems}
          onClose={() => {
            storyGalleryItems.forEach((item) => URL.revokeObjectURL(item.url));
            setStoryGalleryItems([]);
          }}
          onNext={(item) => {
            if (storyPreview) URL.revokeObjectURL(storyPreview);
            setStoryFile(item.file);
            setStoryFileType(item.type === 'video' ? 'video' : 'image');
            setStoryPreview(item.url);
            setStoryGalleryItems([]);
            setShowStoryModal(true);
          }}
        />
      )}

      {showStoryModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-2xl">
            <h2 className="text-lg font-bold mb-4">Upload Story</h2>
            <form onSubmit={handleStoryUpload} className="space-y-4">
              {!storyFile ? (
                <label className="cursor-pointer border-2 border-dashed border-gray-300 rounded-xl p-6 flex flex-col items-center justify-center hover:bg-gray-50 transition">
                  <Camera size={32} className="text-gray-400 mb-2" />
                  <span className="text-sm font-bold text-gray-600">Select Image or Video</span>
                  <span className="text-[10px] text-gray-400 mt-1">Max 50MB for video</span>
                  <input type="file" className="hidden" accept="image/*,video/*" onChange={handleStoryFileChange} />
                </label>
              ) : (
                <div className="space-y-3">
                  <div className="relative rounded-xl overflow-hidden bg-gray-900 flex items-center justify-center min-h-[200px]">
                    {storyFileType === 'image' && storyPreview && (
                      <img src={storyPreview} alt="Story preview" className="max-h-[300px] w-full object-contain" />
                    )}
                    {storyFileType === 'video' && storyPreview && (
                      <video src={storyPreview} controls className="max-h-[300px] w-full object-contain" />
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (storyPreview) URL.revokeObjectURL(storyPreview);
                        setStoryFile(null);
                        setStoryPreview(null);
                        setStoryFileType(null);
                      }}
                      className="absolute top-2 right-2 bg-black/70 text-white p-2 rounded-full hover:bg-red-500 transition"
                      aria-label="Remove selected file"
                    >
                      <X size={16} />
                    </button>
                    <div className="absolute bottom-2 left-2 bg-black/60 text-white text-[10px] px-2 py-1 rounded-full font-bold">
                      {storyFileType === 'image' ? '🖼️ Image' : '🎥 Video'}
                    </div>
                  </div>

                  <div className="text-xs text-gray-500 truncate">
                    <span className="font-bold text-gray-700">Selected:</span> {storyFile.name}
                  </div>

                  <div>
                    <label className="mb-1 block text-[10px] font-bold uppercase tracking-wide text-gray-500">Story privacy</label>
                    <select
                      value={storyVisibility}
                      onChange={(event) => setStoryVisibility(event.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-700 outline-none focus:ring-2 focus:ring-[#00A3FF]"
                    >
                      <option value="public">Public</option>
                      <option value="friends">Close Friends</option>
                    </select>
                  </div>

                  <label className="cursor-pointer flex items-center justify-center gap-2 text-sm font-bold text-[#00A3FF] bg-blue-50 hover:bg-blue-100 px-4 py-2 rounded-xl transition">
                    <Camera size={16} /> Change file
                    <input type="file" className="hidden" accept="image/*,video/*" onChange={handleStoryFileChange} />
                  </label>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={resetStoryModal}
                  className="flex-1 py-2 text-sm font-bold text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadingStory || !storyFile}
                  className="flex-1 py-2 text-sm font-bold text-white bg-[#00A3FF] rounded-lg disabled:opacity-50 hover:bg-blue-600 transition"
                >
                  {uploadingStory ? 'Uploading...' : 'Post Story'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}