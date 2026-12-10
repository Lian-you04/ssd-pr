function getRequestTarget(req, property) {
  switch (property) {
    case 'body':
      return req.body;
    case 'params':
      return req.params;
    case 'query':
      return req.query;
    default:
      throw new Error('Unsupported validation target.');
  }
}

function setRequestTarget(req, property, value) {
  switch (property) {
    case 'body':
      req.body = value;
      return;
    case 'params':
      req.params = value;
      return;
    case 'query':
      req.query = value;
      return;
    default:
      throw new Error('Unsupported validation target.');
  }
}

function validate(schema, property = 'body') {
  return (req, res, next) => {
    const target = getRequestTarget(req, property);
    const { error, value } = schema.validate(target, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const messages = error.details.map((d) => d.message);
      return res.status(400).json({
        error: 'Validation failed.',
        details: messages,
      });
    }

    setRequestTarget(req, property, value);
    next();
  };
}

module.exports = { validate };
