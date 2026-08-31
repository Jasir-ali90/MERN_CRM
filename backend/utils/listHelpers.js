// Shared helpers for list endpoints: search, sort, pagination

// Parse page/limit from query with sane defaults and caps
const getPagination = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));
  return { page, limit, skip: (page - 1) * limit };
};

// Whitelist-based sort parsing. sortable = { queryField: mongoField }
const getSort = (query, sortable) => {
  const sortBy = query.sortBy && sortable[query.sortBy] ? sortable[query.sortBy] : "createdAt";
  const order = query.order === "asc" ? 1 : -1;
  return { [sortBy]: order };
};

// Build a paginated response payload
const paginatedResponse = (items, total, page, limit) => ({
  items,
  total,
  page,
  pages: Math.ceil(total / limit) || 1,
  limit,
});

// Escape user input used inside RegExp
const escapeRegex = (str = "") => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

module.exports = { getPagination, getSort, paginatedResponse, escapeRegex };
