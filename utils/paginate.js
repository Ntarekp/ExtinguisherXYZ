const getPagination = ({ page = 1, limit = 10 } = {}) => {
  page  = parseInt(page);
  limit = parseInt(limit);
  const offset  = (page - 1) * limit;
  const paginate = (count) => ({
    total: count, page, limit,
    totalPages: Math.ceil(count / limit),
  });
  return { page, limit, offset, paginate };
};

module.exports = { getPagination };
