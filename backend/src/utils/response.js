// Consistent API response helpers
export const ok = (res, data, status = 200) =>
  res.status(status).json({ success: true, data })

export const fail = (res, message, status = 400) =>
  res.status(status).json({ success: false, error: message })

export const Errors = {
  unauthorized: (res) => fail(res, 'Unauthorized. Please log in.', 401),
  forbidden:    (res) => fail(res, 'You do not have permission.', 403),
  notFound:     (res, r = 'Resource') => fail(res, `${r} not found.`, 404),
  validation:   (res, msg) => fail(res, msg, 422),
  server:       (res) => fail(res, 'Something went wrong. Please try again.', 500),
}
