const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

const parseFutureDate = (dateInput) => {
  const parsed = new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) {
    return { valid: false, error: 'Invalid event date format' };
  }
  if (parsed <= new Date()) {
    return { valid: false, error: 'Event date must be in the future' };
  }
  return { valid: true, value: parsed };
};

const validateCreateEventInput = (body = {}) => {
  const errors = [];
  const data = {};

  if (!isNonEmptyString(body.name)) errors.push('Event name is required');
  else data.name = body.name.trim();

  if (!isNonEmptyString(body.eventCode)) errors.push('Event code is required');
  else data.eventCode = body.eventCode.trim().toUpperCase();

  if (!isNonEmptyString(body.description)) errors.push('Event description is required');
  else data.description = body.description.trim();

  if (!isNonEmptyString(body.category)) errors.push('Event category is required');
  else data.category = body.category.trim();

  if (!isNonEmptyString(body.venue)) errors.push('Event venue is required');
  else data.venue = body.venue.trim();

  if (!body.date) {
    errors.push('Event date is required');
  } else {
    const dateCheck = parseFutureDate(body.date);
    if (!dateCheck.valid) errors.push(dateCheck.error);
    else data.date = dateCheck.value;
  }

  if (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0) {
    errors.push('Ticket price must be a non-negative number');
  } else {
    data.price = body.price;
  }

  if (!Number.isInteger(body.totalSeats) || body.totalSeats < 1) {
    errors.push('Total seats must be a positive integer');
  } else {
    data.totalSeats = body.totalSeats;
  }

  return { isValid: errors.length === 0, errors, data };
};

const validateUpdateEventInput = (body = {}) => {
  const errors = [];
  const data = {};

  const stringFields = ['name', 'description', 'category', 'venue'];
  for (const field of stringFields) {
    if (body[field] !== undefined) {
      if (!isNonEmptyString(body[field])) {
        errors.push(`Event ${field} cannot be empty`);
      } else {
        data[field] = body[field].trim();
      }
    }
  }

  if (body.eventCode !== undefined) {
    if (!isNonEmptyString(body.eventCode)) {
      errors.push('Event code cannot be empty');
    } else {
      data.eventCode = body.eventCode.trim().toUpperCase();
    }
  }

  if (body.date !== undefined) {
    const dateCheck = parseFutureDate(body.date);
    if (!dateCheck.valid) errors.push(dateCheck.error);
    else data.date = dateCheck.value;
  }

  if (body.price !== undefined) {
    if (typeof body.price !== 'number' || Number.isNaN(body.price) || body.price < 0) {
      errors.push('Ticket price must be a non-negative number');
    } else {
      data.price = body.price;
    }
  }

  if (body.totalSeats !== undefined) {
    if (!Number.isInteger(body.totalSeats) || body.totalSeats < 1) {
      errors.push('Total seats must be a positive integer');
    } else {
      data.totalSeats = body.totalSeats;
    }
  }

  if (errors.length === 0 && Object.keys(data).length === 0) {
    errors.push('At least one valid field is required for update');
  }

  return { isValid: errors.length === 0, errors, data };
};

const validateEventQuery = (query = {}) => {
  const errors = [];
  const filters = {};

  if (query.search !== undefined) {
    if (typeof query.search !== 'string') errors.push('Invalid search parameter');
    else if (query.search.trim()) filters.search = query.search.trim();
  }

  if (query.category !== undefined) {
    if (typeof query.category !== 'string') errors.push('Invalid category parameter');
    else if (query.category.trim()) filters.category = query.category.trim();
  }

  if (query.venue !== undefined) {
    if (typeof query.venue !== 'string') errors.push('Invalid venue parameter');
    else if (query.venue.trim()) filters.venue = query.venue.trim();
  }

  if (query.minPrice !== undefined) {
    const minPrice = Number(query.minPrice);
    if (Number.isNaN(minPrice) || minPrice < 0) {
      errors.push('minPrice must be a non-negative number');
    } else {
      filters.minPrice = minPrice;
    }
  }

  if (query.maxPrice !== undefined) {
    const maxPrice = Number(query.maxPrice);
    if (Number.isNaN(maxPrice) || maxPrice < 0) {
      errors.push('maxPrice must be a non-negative number');
    } else {
      filters.maxPrice = maxPrice;
    }
  }

  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    errors.push('minPrice cannot be greater than maxPrice');
  }

  if (query.date !== undefined) {
    const parsed = new Date(query.date);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('Invalid date filter format');
    } else {
      filters.date = parsed;
    }
  }

  return { isValid: errors.length === 0, errors, filters };
};

const validateAddSeatsInput = (body = {}) => {
  const errors = [];
  const additionalSeats =
    body.additionalSeats !== undefined ? body.additionalSeats : body.seats;

  if (!Number.isInteger(additionalSeats) || additionalSeats < 1) {
    errors.push('additionalSeats must be a positive integer');
  }

  return {
    isValid: errors.length === 0,
    errors,
    additionalSeats,
  };
};

module.exports = {
  validateCreateEventInput,
  validateUpdateEventInput,
  validateEventQuery,
  validateAddSeatsInput,
};
