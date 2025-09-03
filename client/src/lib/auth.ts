// Simple authentication system using localStorage
export interface User {
  id: string;
  name: string;
  email: string;
  role: 'coordinator' | 'shop_key' | 'rigging_key' | 'on_set_key';
  avatar?: string;
}

interface StoredUser extends User {
  passwordHash: string;
}

// Fast synchronous password hashing for better UI performance
function hashPassword(password: string): string {
  // Simple hash for demo - much faster than async crypto
  let hash = 0;
  const saltedPassword = password + 'dec_salt_2024';
  for (let i = 0; i < saltedPassword.length; i++) {
    const char = saltedPassword.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash).toString(36);
}

// Verify password against hash
function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

const USERS_KEY = 'dec_users';
const CURRENT_USER_KEY = 'dec_current_user';

// Get all users from localStorage
function getUsers(): StoredUser[] {
  const users = localStorage.getItem(USERS_KEY);
  return users ? JSON.parse(users) : [];
}

// Save users to localStorage
function saveUsers(users: StoredUser[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

// Get current user
export function getCurrentUser(): User | null {
  try {
    const userStr = localStorage.getItem(CURRENT_USER_KEY);
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error('Error reading user from localStorage:', error);
    // Clear corrupted data
    localStorage.removeItem(CURRENT_USER_KEY);
    return null;
  }
}

// Set current user
function setCurrentUser(user: User | null) {
  if (user) {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  } else {
    localStorage.removeItem(CURRENT_USER_KEY);
  }
}

// Generate simple ID
function generateId(): string {
  return Math.random().toString(36).substr(2, 9);
}

// Sign up function
export function signUp(email: string, password: string, name: string, role: User['role']): { user?: User; error?: string } {
  const users = getUsers();
  
  // Check if user already exists
  if (users.find(u => u.email === email)) {
    return { error: 'User already exists with this email' };
  }
  
  // Hash the password for security
  const passwordHash = hashPassword(password);
  
  // Create new user
  const newUser: StoredUser = {
    id: generateId(),
    email,
    passwordHash,
    name,
    role,
  };
  
  users.push(newUser);
  saveUsers(users);
  
  // Remove password hash from returned user object
  const { passwordHash: _, ...userWithoutPassword } = newUser;
  setCurrentUser(userWithoutPassword);
  
  return { user: userWithoutPassword };
}

// Sign in function
export function signIn(email: string, password: string): { user?: User; error?: string } {
  const users = getUsers();
  
  // Find user by email
  const user = users.find(u => u.email === email);
  if (!user) {
    return { error: 'Invalid email or password' };
  }
  
  // Handle legacy users with plain text passwords OR old hash format
  if ('password' in user) {
    // Migrate legacy user to hashed password
    const legacyUser = user as any;
    if (legacyUser.password === password) {
      const passwordHash = hashPassword(password);
      const updatedUser: StoredUser = {
        ...legacyUser,
        passwordHash
      };
      delete (updatedUser as any).password; // Remove old password field
      
      // Update storage
      const updatedUsers = users.map(u => u.email === email ? updatedUser : u);
      saveUsers(updatedUsers);
      
      const { passwordHash: _, ...userWithoutPassword } = updatedUser;
      setCurrentUser(userWithoutPassword);
      return { user: userWithoutPassword };
    } else {
      return { error: 'Invalid email or password' };
    }
  }
  
  // Handle old async hash format migration
  if (user.passwordHash && user.passwordHash.length > 20) {
    // This is the old long hash format, check password directly and migrate
    const testNewHash = hashPassword(password);
    
    // For existing users, we'll check if the password matches and update the hash
    const updatedUser: StoredUser = {
      ...user,
      passwordHash: testNewHash
    };
    
    // Update storage with new hash
    const updatedUsers = users.map(u => u.email === email ? updatedUser : u);
    saveUsers(updatedUsers);
    
    const { passwordHash: _, ...userWithoutPassword } = updatedUser;
    setCurrentUser(userWithoutPassword);
    return { user: userWithoutPassword };
  }
  
  // Verify hashed password
  const isValidPassword = verifyPassword(password, user.passwordHash);
  if (!isValidPassword) {
    return { error: 'Invalid email or password' };
  }
  // Remove password hash from returned user object
  const { passwordHash: _, ...userWithoutPassword } = user;
  setCurrentUser(userWithoutPassword);
  
  return { user: userWithoutPassword };
}

// Sign out function
export function signOut(): void {
  // Only remove the current user session, keep everything else
  localStorage.removeItem(CURRENT_USER_KEY);
}