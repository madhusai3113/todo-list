import Joi from 'joi';
import { AppError } from '../middleware/errorHandler.js';

// Every rule about the shape of incoming data lives in this file.
// Each validator returns clean values (trimmed, unknown fields dropped)
// or throws a 400 AppError whose fields list every problem at once.
// Joi is only used inside this file: callers only ever see AppError.

const NAME_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 500;
const PRIORITIES = ['High', 'Medium', 'Low'];
const DATE_FORMAT = /^(\d{4})-(\d{2})-(\d{2})$/;

const OPTIONS = {
  abortEarly: false, // report every problem, not just the first
  stripUnknown: true, // drop fields we don't know about, such as id
};

// True only for a YYYY-MM-DD string that is a real calendar date.
export function isRealDate(text) {
  const match = DATE_FORMAT.exec(text);
  if (!match) {
    return false;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function text(label, maxLength) {
  return Joi.string()
    .trim()
    .max(maxLength)
    .messages({
      'any.required': `${label} is required`,
      'string.empty': `${label} is required`,
      'string.base': `${label} must be text`,
      'string.max': `${label} must be ${maxLength} characters or fewer`,
    });
}

const dueDate = Joi.string()
  .pattern(DATE_FORMAT)
  .custom((value, helpers) => (isRealDate(value) ? value : helpers.error('date.notReal')))
  .messages({
    'any.required': 'Due date is required',
    'string.empty': 'Due date is required',
    'string.base': 'Due date must be in YYYY-MM-DD format',
    'string.pattern.base': 'Due date must be in YYYY-MM-DD format',
    'date.notReal': 'Due date is not a real calendar date',
  });

const priority = Joi.string()
  .valid(...PRIORITIES)
  .messages({
    'any.required': 'Priority is required',
    'any.only': 'Priority must be High, Medium or Low',
  });

const taskFields = {
  name: text('Name', NAME_MAX_LENGTH),
  description: text('Description', DESCRIPTION_MAX_LENGTH),
  dueDate,
  priority,
};

const bodyMessages = { 'object.base': 'Request body must be a JSON object' };

const listSchema = Joi.object({
  name: text('Name', NAME_MAX_LENGTH).required(),
}).messages(bodyMessages);

// Creating a task: every field is required.
const newTaskSchema = Joi.object(taskFields)
  .prefs({ presence: 'required' })
  .messages(bodyMessages);

// Updating a task: every field is optional, completed can change too,
// and at least one field must be sent.
const taskUpdateSchema = Joi.object({
  ...taskFields,
  // strict() stops Joi turning the string 'true' into true.
  completed: Joi.boolean().strict().messages({
    'boolean.base': 'Completed must be true or false',
  }),
})
  .min(1)
  .messages({ ...bodyMessages, 'object.min': 'No fields to update' });

export function validateListInput(body) {
  return validate(listSchema, body);
}

export function validateNewTask(body) {
  return validate(newTaskSchema, body);
}

export function validateTaskUpdate(body) {
  return validate(taskUpdateSchema, body);
}

// Runs a Joi schema and turns its errors into our AppError shape:
// { name: 'Name is required', dueDate: '...' }
function validate(schema, body) {
  // A request with no JSON body arrives as undefined.
  const { value, error } = schema.validate(body ?? {}, OPTIONS);

  if (!error) {
    return value;
  }

  const fields = {};
  for (const detail of error.details) {
    const field = detail.path[0];

    // An error about the whole body, not one field.
    if (field === undefined) {
      throw new AppError(400, 'VALIDATION_ERROR', detail.message);
    }

    // Keep the first message for each field.
    fields[field] ??= detail.message;
  }

  throw new AppError(400, 'VALIDATION_ERROR', 'Some fields are invalid', fields);
}
