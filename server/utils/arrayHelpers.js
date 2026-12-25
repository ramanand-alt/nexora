// server/utils/arrayHelpers.js

/**
 * Check if an array of ObjectIds (or populated docs) contains a given id string.
 * Handles: [ObjectId], [{_id: ObjectId}], or mixed.
 */
function includesId(arr, id) {
  if (!Array.isArray(arr) || !id) return false;
  const target = String(id);
  return arr.some((item) => {
    if (item == null) return false;
    const itemId = item._id != null ? item._id : item;
    return String(itemId) === target;
  });
}

/**
 * Remove all occurrences of id from the array (returns a new array).
 * Works with ObjectIds or populated docs.
 */
function removeId(arr, id) {
  if (!Array.isArray(arr) || !id) return arr || [];
  const target = String(id);
  return arr.filter((item) => {
    if (item == null) return true;
    const itemId = item._id != null ? item._id : item;
    return String(itemId) !== target;
  });
}

module.exports = { includesId, removeId };