const asyncHandler = require('../../utils/async-handler');
const contactService = require('./contact.service');

module.exports = {
  submit: asyncHandler(async (req, res) => {
    const result = await contactService.submit(req.validated.body, {
      ip: req.ip || req.socket?.remoteAddress,
      userAgent: req.get('user-agent'),
    });

    const status = result.honeypotTriggered ? 200 : 201;
    res.status(status).json({
      data: {
        message: result.message,
      },
    });
  }),
};
