// server/models/Application.js
const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },
    applicant: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },

    // Step 1
    fullName: { type: String, required: true },
    profilePictureUrl: { type: String },
    dob: { type: Date, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other', ''] },
    email: { type: String, required: true },
    mobile: { type: String, required: true },
    altMobile: { type: String },

    // Step 2 Address
    country: { type: String, required: true },
    province: { type: String, required: true },
    district: { type: String, required: true },
    municipality: { type: String, required: true },
    wardNumber: { type: String, required: true },
    currentAddress: { type: String, required: true },
    permanentAddress: { type: String },

    // Step 3 Education — FIX: renamed to avoid duplicate field
    educationLevel: { type: String, required: true },
    institutionName: { type: String, required: true },
    faculty: { type: String },
    course: { type: String },
    startYear: { type: String },
    completionYear: { type: String },
    educationStatus: {
      type: String,
      enum: ['Studying', 'Completed', 'Awaiting Results', 'Dropout'],
    },
    gpa: { type: String },
    gradCertUrl: { type: String },
    transcriptUrl: { type: String },

    // Step 4 Professional
    experienceLevel: {
      type: String,
      enum: ['Fresher', 'Less than 1 Year', '1-2 Years', '2-5 Years', '5-10 Years', '10+ Years'],
    },
    employmentStatus: { type: String }, // was the duplicate currentStatus
    totalExperience: { type: String },
    currentCompany: { type: String },
    previousPosition: { type: String },
    previousResponsibilities: { type: String },
    keySkills: { type: String },
    techSkills: { type: String },
    softSkills: { type: String },
    certifications: { type: String },
    portfolioUrl: { type: String },
    linkedinUrl: { type: String },
    githubUrl: { type: String },

    // Step 5
    whyJoin: { type: String },
    whyInterest: { type: String },
    suitableForRole: { type: String },
    expectedSalary: { type: String },
    expectedStipend: { type: String },
    availableDate: { type: Date },
    preferredWorkMode: { type: String },
    preferredLocation: { type: String },
    noticePeriod: { type: String },
    additionalMessage: { type: String },

    // Step 6 Documents
    resumeUrl: { type: String, required: true },
    passportPhotoUrl: { type: String },
    citizenshipUrl: { type: String },
    academicDocsUrl: { type: String },
    experienceLetterUrl: { type: String },

    status: {
      type: String,
      enum: ['Pending', 'Reviewed', 'Shortlisted', 'Interviewing', 'Accepted', 'Rejected'],
      default: 'Pending',
    },
    interviewDetails: {
      date: String,
      time: String,
      link: String,
      message: String,
    },
  },
  { timestamps: true }
);

module.exports =
  mongoose.models.Application || mongoose.model('Application', applicationSchema);