import { authService } from '../services/auth.service.js'
import { validateRegister, validateLogin } from '../validators/index.js'
import { ok, fail, Errors } from '../utils/response.js'

export const authController = {
  async register(req, res) {
    try {
      const err = validateRegister(req.body)
      if (err) return Errors.validation(res, err)
      const result = await authService.register(req.body)
      if (result.error) return fail(res, result.error, 409)
      return ok(res, result, 201)
    } catch (e) { console.error('[register]', e); return Errors.server(res) }
  },

  async login(req, res) {
    try {
      const err = validateLogin(req.body)
      if (err) return Errors.validation(res, err)
      const result = await authService.login(res, req.body)
      if (result.error) return fail(res, result.error, 401)
      return ok(res, result)
    } catch (e) { console.error('[login]', e); return Errors.server(res) }
  },

  logout(req, res) {
    return ok(res, authService.logout(res))
  },

  me(req, res) {
    return ok(res, { user: req.user })
  },
}
