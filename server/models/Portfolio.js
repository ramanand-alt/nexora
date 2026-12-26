const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema({
  title: { type: String, trim: true, required: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000 },
  imageUrl: String,
  galleryUrls: [{ type: String }],
  link: { type: String, trim: true },
  repoUrl: { type: String, trim: true },
  tags: [{ type: String }],
  category: { type: String, trim: true, maxlength: 60 },
  featured: { type: Boolean, default: false },
  startDate: String,
  endDate: String,
  views: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

const portfolioSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true,
  },
  enabled: { type: Boolean, default: false },
  slug: { type: String, lowercase: true, trim: true, maxlength: 30 },

  headline: { type: String, trim: true, maxlength: 120 },
  tagline: { type: String, trim: true, maxlength: 200 },
  typingRoles: [{ type: String, maxlength: 60 }],
  location: { type: String, trim: true, maxlength: 120 },
  availability: {
    type: String,
    enum: ['available', 'busy', 'not_available', ''],
    default: '',
  },
  avatarUrl: String,
  coverImageUrl: String,
  cvUrl: String,
  hireMeEnabled: { type: Boolean, default: true },
  hireMeEmail: { type: String, trim: true },
  resumeLabel: { type: String, trim: true, default: 'Download CV' },

  about: { type: String, trim: true, maxlength: 4000 },
  careerObjective: { type: String, trim: true, maxlength: 600 },
  interests: [{ type: String, maxlength: 80 }],
  achievements: [{ type: String, maxlength: 200 }],
  philosophy: { type: String, trim: true, maxlength: 600 },
  goals: [{ type: String, maxlength: 200 }],
  aboutImageUrl: String,

  skills: [{
    category: { type: String, trim: true, maxlength: 60 },
    items: [{
      name: { type: String, trim: true },
      level: { type: Number, min: 0, max: 100, default: 80 },
    }],
  }],
  softSkills: [{ type: String, maxlength: 60 }],

  projects: [projectSchema],
  services: [{
    title: { type: String, trim: true, required: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 1000 },
    icon: { type: String, trim: true },
    priceRange: { type: String, trim: true, maxlength: 60 },
    featured: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  }],
  certificates: [{
    title: { type: String, trim: true, required: true, maxlength: 160 },
    issuer: { type: String, trim: true, maxlength: 160 },
    issueDate: String,
    imageUrl: String,
    pdfUrl: String,
    verifyUrl: { type: String, trim: true },
    createdAt: { type: Date, default: Date.now },
  }],
  testimonials: [{
    clientName: { type: String, trim: true, required: true, maxlength: 120 },
    clientTitle: { type: String, trim: true, maxlength: 120 },
    clientCompany: { type: String, trim: true, maxlength: 120 },
    clientPhotoUrl: String,
    content: { type: String, trim: true, required: true, maxlength: 1000 },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    approved: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  }],
  posts: [{
    title: { type: String, trim: true, required: true, maxlength: 200 },
    slug: { type: String, trim: true, lowercase: true, maxlength: 200 },
    excerpt: { type: String, trim: true, maxlength: 300 },
    content: { type: String, trim: true, maxlength: 20000 },
    coverImageUrl: String,
    featuredImageUrl: String,
    fontFamily: { type: String, default: 'inter' },
    scheduledAt: Date,
    tags: [{ type: String }],
    published: { type: Boolean, default: false },
    publishedAt: Date,
    views: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  }],

  contactEmail: { type: String, trim: true },
  contactPhone: { type: String, trim: true },
  contactAddress: { type: String, trim: true },
  googleMapsEmbedUrl: { type: String, trim: true, maxlength: 500 },
  googleMapsLocation: { type: String, trim: true, maxlength: 300 },
  whatsappUrl: { type: String, trim: true },
  socialLinks: [{
    platform: { type: String, trim: true },
    url: { type: String, trim: true },
  }],

  theme: {
    type: String,
    enum: ['gradient', 'dark', 'light', 'minimal', 'ocean', 'sunset'],
    default: 'gradient',
  },
  accentColor: { type: String, default: '#00A3FF' },
  fontFamily: {
    type: String,
    enum: ['inter', 'poppins', 'dm', 'space'],
    default: 'inter',
  },
  template: {
    type: String,
    enum: ['modern', 'classic', 'creative', 'minimal'],
    default: 'modern',
  },
  sections: [{
    key: {
      type: String,
      enum: [
        'hero', 'about', 'skills', 'education', 'experience', 'projects',
        'services', 'certificates', 'testimonials', 'blog', 'contact', 'social',
      ],
      required: true,
    },
    label: { type: String, default: '' },
    visible: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  }],

  seoTitle: { type: String, trim: true, maxlength: 120 },
  seoDescription: { type: String, trim: true, maxlength: 200 },
  seoKeywords: [{ type: String }],
  ogImageUrl: String,
  noIndex: { type: Boolean, default: false },

  views: { type: Number, default: 0 },
  lastViewedAt: { type: Date, default: null },
  uniqueVisitorIds: [{ type: String }],
  dailyViews: [{
    date: String,
    count: { type: Number, default: 0 },
  }],
  resumeDownloads: { type: Number, default: 0 },
  contactSubmissions: { type: Number, default: 0 },
  projectViews: { type: Number, default: 0 },
}, { timestamps: true });

portfolioSchema.index({ slug: 1 }, { unique: true, sparse: true });

module.exports =
  mongoose.models.Portfolio ||
  mongoose.model('Portfolio', portfolioSchema);
