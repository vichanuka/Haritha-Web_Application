import bcrypt from "bcrypt"
import userModel from "../models/userModel.js";
import refreshTokenModel from "../models/refreshTokenModel.js";
import {
    signAccessToken, issueRefreshToken, findRefreshToken, clearRefreshCookie, clientOf,
} from "../utils/tokens.js";

const publicUser = (user) => ({ name: user.name, email: user.email, role: user.role });

// Sends a new access token and sets a new refresh cookie.
const startSession = async (res, user, client, status = 200) => {
    await issueRefreshToken(res, user._id, client);
    res.status(status).json({ success: true, token: signAccessToken(user), user: publicUser(user) });
};

// One message for "no such user" and "wrong password", so the login form
// cannot be used to find out which emails are registered.
const INVALID_LOGIN = "Invalid email or password";

//login user
const loginUser = async (req,res) =>{
    const { email, password } = req.body;
    const client = clientOf(req);
    const user = await userModel.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ success: false, message: INVALID_LOGIN });
    }
    if (client === "admin" && user.role !== "admin") {
        return res.status(403).json({ success: false, message: "This account does not have admin access" });
    }
    await startSession(res, user, client);
}

//register user
const registerUser = async (req,res)=>{
    const { name, email, password } = req.body;
    const exists = await userModel.findOne({ email });
    if (exists) {
        return res.status(409).json({ success: false, message: "An account with this email already exists" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userModel.create({ name, email, password: hashedPassword });
    await startSession(res, user, "web", 201);
}

// Exchanges the refresh cookie for a new access token. The refresh token is
// rotated (old one deleted, new one issued) so a stolen cookie works only once.
const refreshSession = async (req, res) => {
    const client = clientOf(req);
    const stored = await findRefreshToken(req, client);
    const user = stored && await userModel.findById(stored.userId);
    if (!stored || !user || (client === "admin" && user.role !== "admin")) {
        if (stored) await stored.deleteOne();
        clearRefreshCookie(res, client);
        return res.status(401).json({ success: false, message: "Please log in" });
    }
    await stored.deleteOne();
    await startSession(res, user, client);
}

const logoutUser = async (req, res) => {
    const client = clientOf(req);
    const stored = await findRefreshToken(req, client);
    if (stored) await refreshTokenModel.deleteOne({ _id: stored._id });
    clearRefreshCookie(res, client);
    res.json({ success: true, message: "Logged out" });
}

export { loginUser, registerUser, refreshSession, logoutUser }
