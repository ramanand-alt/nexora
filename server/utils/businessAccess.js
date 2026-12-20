const mongoose = require('mongoose');
const Business = require('../models/Business');

const MANAGER_PROFILE_FIELDS = [
  '_id',
  'brandName',
  'legalName',
  'logoUrl',
  'bannerUrl',
  'status',
  'businessCategory',
  'district',
  'companyEmail',
  'contactNumber',
  'website',
  'description',
  'fullAddress',
  'tole',
  'municipality',
  'province',
  'country',
  'companySize',
  'createdAt',
];

async function getBusinessAccess(userId, businessId) {
  if (!userId || !businessId || !mongoose.Types.ObjectId.isValid(businessId)) return null;

  const business = await Business.findById(businessId);
  if (!business) return null;

  if (String(business.owner) === String(userId)) {
    return { business, permissions: ['full'], role: 'owner' };
  }

  const manager = (business.managers || []).find(
    (entry) => String(entry.user) === String(userId)
  );
  if (!manager) return null;

  return {
    business,
    permissions: manager.permissions || [],
    role: 'manager',
  };
}

async function getUserBusinessAccess(userId, businessId) {
  if (!userId) return null;
  if (businessId) return getBusinessAccess(userId, businessId);

  const owned = await Business.findOne({ owner: userId }).select('_id');
  if (owned) return getBusinessAccess(userId, owned._id);

  const managed = await Business.findOne({ 'managers.user': userId }).select('_id');
  return managed ? getBusinessAccess(userId, managed._id) : null;
}

function hasPermission(permissions, scope) {
  return Array.isArray(permissions) &&
    (permissions.includes('full') || permissions.includes(scope));
}

function businessForAccess(access) {
  const { business, role } = access;
  if (role === 'owner') return business;

  const value = typeof business.toObject === 'function' ? business.toObject() : { ...business };
  delete value.owner;
  delete value.managers;
  delete value.followers;

  return Object.fromEntries(
    MANAGER_PROFILE_FIELDS
      .filter((field) => value[field] !== undefined)
      .map((field) => [field, value[field]])
  );
}

module.exports = {
  getBusinessAccess,
  getUserBusinessAccess,
  hasPermission,
  businessForAccess,
};
