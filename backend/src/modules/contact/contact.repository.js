const prisma = require('../../database/prisma');

module.exports = {
  createContactMessage(data) {
    return prisma.contactMessage.create({ data });
  },
  updateContactMessageStatus(id, status) {
    return prisma.contactMessage.update({
      where: { id },
      data: { status },
    });
  },
};
