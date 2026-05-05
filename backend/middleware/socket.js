// Attaches the Socket.IO instance to req.io so any route can emit events
const socketMiddleware = (io) => (req, res, next) => {
  req.io = io;
  next();
};

module.exports = socketMiddleware;
