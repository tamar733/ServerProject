import {User,IUser} from './UserModel';
import { logger } from '../../Utils/Logger';
import { JWTUtils } from '../../Routers/Authentication/JwtUtils';

export class UserService {
// add new user
  async register(userData: any) {
    const { name, email, password, role, userId } = userData;
    const user = new User({
        _id: userId,
        name,
        email,
        password,
        role
    });
    await user.save();
    logger.info(`User registered: ${userId}`);
    return {
        message: "User registered successfully",
        userId: user._id,
        name: user.name,
        email: user.email,
        role: user.role
    };
}

// login user
  async login(loginData: any) {
  const { userId, password } = loginData;
  console.log(userId, password);
  const user = await User.findOne({ _id: userId });
  console.log(user);
  if (!user || !(await (user as any).comparePassword(password))) {
    logger.error('Login failed: Invalid credentials');
    throw new Error('Invalid credentials');
  }
  const token = JWTUtils.generateToken(user._id, user.role);
  logger.info(`User logged in: ${user._id}`);
  return {
      message: "Login successful",
      token,
      user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role
      }
  };
}
}


