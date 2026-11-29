const jwt = require('jsonwebtoken');
const protect = (req, res, next) => {
 const authHeader = req.headers.authorization;
 if (!authHeader || !authHeader.startsWith('Bearer ')) {
 return res.status(401).json({ message: 'Not authorized, token missing' });
 }
 try {
 const token = authHeader.split(' ')[1];
 req.user = jwt.verify(token, process.env.JWT_SECRET);
 next();
 } catch (error) {
 res.status(401).json({ message: 'Token invalid or expired' });
 }
};
const authorizeRoles = (...roles) => (req, res, next) => {
 if (!roles.includes(req.user.role)) {
 return res.status(403).json({ message: 'Access denied for your role' });
 }
 next();
};
module.exports = { protect, authorizeRoles };