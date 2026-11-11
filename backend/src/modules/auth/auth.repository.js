const prisma = require('../../database/prisma');

module.exports = {
  createUser(data) {
    return prisma.user.create({ data });
  },
  findUserByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },
  updateUser(id, data) {
    return prisma.user.update({ where: { id }, data });
  },
};
