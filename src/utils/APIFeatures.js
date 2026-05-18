class APIFeatures {
  constructor(query, queryString) {
    this.query = query;           // a Mongoose query (e.g., Event.find())
    this.queryString = queryString; // req.query from Express (e.g., { page: '2', sort: 'price' })
  }

  filter() {
    // 1. Make a copy and remove special fields we'll handle separately
    const queryObj = { ...this.queryString };
    const excluded = ['page', 'limit', 'sort', 'fields', 'search'];
    excluded.forEach((field) => delete queryObj[field]);

    // 2. Translate minPrice/maxPrice → MongoDB operators
    const mongoQuery = {};
    for (const key in queryObj) {
      if (key === 'minPrice') {
        mongoQuery.price = { ...mongoQuery.price, $gte: Number(queryObj.minPrice) };
      } else if (key === 'maxPrice') {
        mongoQuery.price = { ...mongoQuery.price, $lte: Number(queryObj.maxPrice) };
      } else if (key === 'minDate') {
        mongoQuery.date = { ...mongoQuery.date, $gte: new Date(queryObj.minDate) };
      } else if (key === 'maxDate') {
        mongoQuery.date = { ...mongoQuery.date, $lte: new Date(queryObj.maxDate) };
      } else {
        // Default: exact match (e.g., ?category=music)
        mongoQuery[key] = queryObj[key];
      }
    }

    this.query = this.query.find(mongoQuery);
    return this; // return `this` so we can chain
  }

  search() {
    if (this.queryString.search) {
      const searchTerm = this.queryString.search;
      // Case-insensitive search in title OR description
      this.query = this.query.find({
        $or: [
          { title: { $regex: searchTerm, $options: 'i' } },
          { description: { $regex: searchTerm, $options: 'i' } },
        ],
      });
    }
    return this;
  }

  sort() {
    if (this.queryString.sort) {
      // Convert "price,-date" → "price -date" (Mongoose's expected format)
      const sortBy = this.queryString.sort.split(',').join(' ');
      this.query = this.query.sort(sortBy);
    } else {
      this.query = this.query.sort('-createdAt'); // default: newest first
    }
    return this;
  }

  limitFields() {
    if (this.queryString.fields) {
      const fields = this.queryString.fields.split(',').join(' ');
      this.query = this.query.select(fields);
    } else {
      this.query = this.query.select('-__v'); // exclude the Mongoose version key
    }
    return this;
  }

  paginate() {

    const page = Math.max(parseInt(this.queryString.page, 10) || 1, 1);
    let limit = parseInt(this.queryString.limit, 10) || 10;
    limit = Math.min(Math.max(limit, 1), 100); // between 1 and 100

    const skip = (page - 1) * limit;
    this.query = this.query.skip(skip).limit(limit);
    return this;
    }
}

module.exports = APIFeatures;