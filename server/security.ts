import helmet from "helmet";
import type { Express, Request, Response, NextFunction } from "express";
import { body, param, query, validationResult, ValidationChain } from "express-validator";

export function setupSecurityHeaders(app: Express) {
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https:", "blob:"],
        connectSrc: ["'self'", "https:", "wss:"],
        frameSrc: ["'self'", "https://create.dreemvr.com"],
        mediaSrc: ["'self'", "https:"],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  }));
  
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=(self)");
    next();
  });
}

export function validate(validations: ValidationChain[]) {
  return async (req: Request, res: Response, next: NextFunction) => {
    await Promise.all(validations.map(validation => validation.run(req)));

    const errors = validationResult(req);
    if (errors.isEmpty()) {
      return next();
    }

    return res.status(400).json({
      error: "Validation failed",
      details: errors.array().map(err => ({
        field: (err as any).path || (err as any).param,
        message: err.msg
      }))
    });
  };
}

export const sanitizeString = (value: string) => {
  if (typeof value !== 'string') return value;
  return value
    .replace(/[<>]/g, '')
    .trim();
};

export const validators = {
  createRegion: [
    body("name")
      .trim()
      .notEmpty().withMessage("Name is required")
      .isLength({ max: 100 }).withMessage("Name must be less than 100 characters")
      .customSanitizer(sanitizeString),
    body("description")
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage("Description must be less than 500 characters")
      .customSanitizer(sanitizeString),
  ],

  createListing: [
    body("title")
      .trim()
      .notEmpty().withMessage("Title is required")
      .isLength({ max: 200 }).withMessage("Title must be less than 200 characters")
      .customSanitizer(sanitizeString),
    body("description")
      .optional()
      .trim()
      .isLength({ max: 5000 }).withMessage("Description must be less than 5000 characters")
      .customSanitizer(sanitizeString),
    body("category")
      .trim()
      .notEmpty().withMessage("Category is required")
      .isIn(["attraction", "accommodation", "restaurant", "shopping", "entertainment", "business"])
      .withMessage("Invalid category"),
    body("regionId")
      .notEmpty().withMessage("Region ID is required")
      .isInt({ min: 1 }).withMessage("Region ID must be a positive integer"),
    body("address")
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage("Address must be less than 500 characters")
      .customSanitizer(sanitizeString),
    body("imageUrl")
      .optional()
      .trim()
      .isURL().withMessage("Image URL must be a valid URL"),
    body("virtualTourId")
      .optional()
      .trim()
      .isLength({ max: 32 }).withMessage("Virtual tour ID must be 32 characters or less")
      .matches(/^[a-zA-Z0-9]*$/).withMessage("Virtual tour ID must be alphanumeric"),
  ],

  createEvent: [
    body("title")
      .trim()
      .notEmpty().withMessage("Title is required")
      .isLength({ max: 200 }).withMessage("Title must be less than 200 characters")
      .customSanitizer(sanitizeString),
    body("description")
      .optional()
      .trim()
      .isLength({ max: 5000 }).withMessage("Description must be less than 5000 characters")
      .customSanitizer(sanitizeString),
    body("regionId")
      .notEmpty().withMessage("Region ID is required")
      .isInt({ min: 1 }).withMessage("Region ID must be a positive integer"),
    body("startDate")
      .notEmpty().withMessage("Start date is required")
      .isISO8601().withMessage("Start date must be a valid ISO date"),
    body("endDate")
      .optional()
      .isISO8601().withMessage("End date must be a valid ISO date"),
    body("address")
      .optional()
      .trim()
      .isLength({ max: 500 }).withMessage("Address must be less than 500 characters")
      .customSanitizer(sanitizeString),
  ],

  createRsvp: [
    body("email")
      .trim()
      .notEmpty().withMessage("Email is required")
      .isEmail().withMessage("Must be a valid email address")
      .normalizeEmail(),
    param("eventId")
      .isInt({ min: 1 }).withMessage("Event ID must be a positive integer"),
  ],

  register: [
    body("username")
      .trim()
      .notEmpty().withMessage("Username is required")
      .isLength({ min: 3, max: 50 }).withMessage("Username must be 3-50 characters")
      .matches(/^[a-zA-Z0-9_]+$/).withMessage("Username can only contain letters, numbers, and underscores"),
    body("password")
      .notEmpty().withMessage("Password is required")
      .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
      .matches(/[a-z]/).withMessage("Password must contain a lowercase letter")
      .matches(/[A-Z]/).withMessage("Password must contain an uppercase letter")
      .matches(/[0-9]/).withMessage("Password must contain a number"),
    body("displayName")
      .optional()
      .trim()
      .isLength({ max: 100 }).withMessage("Display name must be less than 100 characters")
      .customSanitizer(sanitizeString),
    body("accountType")
      .optional()
      .isIn(["individual", "business"]).withMessage("Account type must be individual or business"),
  ],

  login: [
    body("username")
      .trim()
      .notEmpty().withMessage("Username is required"),
    body("password")
      .notEmpty().withMessage("Password is required"),
  ],

  idParam: [
    param("id")
      .isInt({ min: 1 }).withMessage("ID must be a positive integer"),
  ],

  pagination: [
    query("page")
      .optional()
      .isInt({ min: 1 }).withMessage("Page must be a positive integer"),
    query("limit")
      .optional()
      .isInt({ min: 1, max: 100 }).withMessage("Limit must be between 1 and 100"),
  ],

  search: [
    query("q")
      .optional()
      .trim()
      .isLength({ max: 200 }).withMessage("Search query must be less than 200 characters")
      .customSanitizer(sanitizeString),
  ],

  aiItinerary: [
    body("regionId")
      .optional()
      .isInt({ min: 1 }).withMessage("Region ID must be a positive integer"),
    body("days")
      .optional()
      .isInt({ min: 1, max: 30 }).withMessage("Days must be between 1 and 30"),
    body("interests")
      .optional()
      .isArray().withMessage("Interests must be an array"),
    body("budget")
      .optional()
      .isIn(["budget", "mid-range", "luxury"]).withMessage("Invalid budget option"),
  ],
};

export function setupETag(app: Express) {
  app.set('etag', 'weak');
}
