const mongoose = require('mongoose');

const businessSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  
  // Step 1: Account Type
  accountType: { type: String, required: true },
  countryOfRegistration: { type: String, required: true },
  userRole: { type: String, required: true },

  // Step 2: Company Info
  legalName: { type: String, required: true },
  brandName: { type: String, required: true },
  registrationNumber: { type: String, required: true },
  registrationDate: { type: Date, required: true },
  panNumber: { type: String, required: true },
  isVatRegistered: { type: Boolean, default: false },
  vatNumber: { type: String },
  companyEmail: { type: String, required: true },
  contactNumber: { type: String, required: true },
  website: { type: String },
  logoUrl: { type: String }, // We'll use Cloudinary for this
  bannerUrl: { type: String },
  establishmentYear: { type: String, required: true },

  // Step 3: Classification
  businessCategory: { type: String },
  businessSubcategory: { type: String },
  industrySector: { type: String },
  description: { type: String },
  employeeCount: { type: String },
  companySize: { type: String },
  productsServices: { type: String },
  operatingAreas: { type: String },

  // Step 4: Address
  country: { type: String, required: true },
  province: { type: String, required: true },
  district: { type: String, required: true },
  municipality: { type: String, required: true },
  wardNumber: { type: String, required: true },
  tole: { type: String, required: true },
  buildingNumber: { type: String },
  fullAddress: { type: String, required: true },
  googleMapsLocation: { type: String },

  // Step 5: Representative
  repFullName: { type: String, required: true },
  repJobTitle: { type: String, required: true },
  repMobile: { type: String, required: true },
  repEmail: { type: String, required: true },
  repRelationship: { type: String },
  idDocType: { type: String },
  idDocNumber: { type: String },
  idDocUrl: { type: String },
  isAuthorized: { type: Boolean, default: true },
  authLetterUrl: { type: String },

  // Step 6: Documents (Cloudinary URLs)
  documents: {
    registrationCertUrl: { type: String },
    panCertUrl: { type: String },
    vatCertUrl: { type: String },
    licenseUrl: { type: String },
    authLetterUrl: { type: String },
    partnershipDeedUrl: { type: String },
    addressProofUrl: { type: String }
  },

  // Step 7: Services
  services: [{ type: String }],
  hiringStatus: { type: String },
  lookingForRoles: [{ type: String }],

  // Step 8 & 9: Status
  isSubmitted: { type: Boolean, default: false },
  status: { type: String, enum: ['Draft', 'Pending', 'Verified', 'Rejected'], default: 'Draft' },
  applicationId: { type: String, unique: true },
  boosted: { type: Boolean, default: false },
  boostedUntil: { type: Date, default: null },
  followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  managers: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    permissions: [{
      type: String,
      enum: ['full', 'jobs', 'internships', 'posts', 'events', 'applicants'],
    }],
    invitedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    addedAt: { type: Date, default: Date.now },
  }],
  
}, { timestamps: true });

module.exports = mongoose.models.Business || mongoose.model('Business', businessSchema);