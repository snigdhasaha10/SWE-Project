import bcrypt from 'bcryptjs';
import * as Crypto from 'expo-crypto';

/**
 * React Native has no Node.js "crypto" module, so bcryptjs cannot create
 * random salts on its own. We give it the phone's secure random number
 * generator from expo-crypto instead. Imported once from the root layout.
 */
bcrypt.setRandomFallback((length: number) => Array.from(Crypto.getRandomBytes(length)));
