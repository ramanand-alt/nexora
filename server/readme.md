# Nexora Backend 🚀

<p align="center">
  <strong>Your World. Your Opportunities.</strong>
  <br/>
  <strong>By Riseup-Tech Software Company.</strong>
</p>

<p align="center">
  The backend infrastructure powering Nexora's digital ecosystem — connecting users, businesses, opportunities, education, and communities.
</p>

<p align="center">
  <img src="YOUR_NEXORA_LOGO_URL" alt="Nexora Logo" width="140"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Backend-Node.js-green"/>
  <img src="https://img.shields.io/badge/Framework-Express.js-black"/>
  <img src="https://img.shields.io/badge/Database-MongoDB-brightgreen"/>
  <img src="https://img.shields.io/badge/Language-JavaScript-yellow"/>
  <img src="https://img.shields.io/badge/Developer-Riseup--Tech-purple"/>
</p>

---

## 🌍 About the Backend

The Nexora Backend is the central server-side infrastructure responsible for managing application data, business logic, authentication, API communication, and integrations.

Developed by **Riseup-Tech Software Company.**, the backend is designed with a modular and scalable architecture to support Nexora's growing digital ecosystem.

It connects the frontend application with databases, external services, and platform functionalities.

## 🎯 Backend Responsibilities

The backend is responsible for:

- User registration and authentication.
- Secure account management.
- User profile management.
- Social networking operations.
- Posts, comments, reactions, and sharing.
- Messaging and notifications.
- Job and employment management.
- Educational content management.
- Marketplace and order management.
- Business account management.
- Community management.
- API security and authorization.
- Database operations.
- Third-party service integrations.

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| JavaScript | Server-side programming |
| MongoDB | NoSQL database |
| Mongoose | Database modeling |
| JSON Web Token (JWT) | Authentication |
| bcryptjs | Password hashing |
| Axios | External API communication |
| Cloudinary | Media storage |
| Socket.IO | Real-time communication |
| Firebase Admin | Push notification services |
| dotenv | Environment configuration |
| CORS | Cross-origin resource sharing |

*The list represents the intended technology stack. Actual dependencies should match the project's package.json.*

## Google Sign-In Configuration

Set `GOOGLE_CLIENT_ID` in the backend environment and `VITE_GOOGLE_CLIENT_ID` in the frontend environment to the same Google OAuth Web client ID. Add the frontend's deployed origin to the client's authorized JavaScript origins in Google Cloud Console. Do not commit environment files or credentials.

## 🏗️ Backend Architecture

Nexora follows a modular backend architecture that separates application responsibilities into different layers.

### Architecture Overview

```text
                  NEXORA CLIENT
                       |
                       |
                 REST API REQUEST
                       |
                       v
                EXPRESS SERVER
                       |
                       v
                  MIDDLEWARE
                       |
             Authentication & Validation
                       |
                       v
                    ROUTES
                       |
                       v
                 CONTROLLERS
                       |
                       v
                   SERVICES
                       |
                       v
                    MODELS
                       |
                       v
                    MONGODB
                       |
                       v
                API RESPONSE
                       |
                       v
                  NEXORA CLIENT
```

## 📁 Backend Project Structure

```text
server/
│
├── config/
│   ├── database.js
│   ├── cloudinary.js
│   └── firebase.js
│
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── postController.js
│   ├── commentController.js
│   ├── messageController.js
│   ├── jobController.js
│   ├── courseController.js
│   ├── productController.js
│   └── orderController.js
│
├── middleware/
│   ├── authMiddleware.js
│   ├── errorMiddleware.js
│   └── uploadMiddleware.js
│
├── models/
│   ├── User.js
│   ├── Post.js
│   ├── Comment.js
│   ├── Message.js
│   ├── Job.js
│   ├── Course.js
│   ├── Product.js
│   └── Order.js
│
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── postRoutes.js
│   ├── commentRoutes.js
│   ├── messageRoutes.js
│   ├── jobRoutes.js
│   ├── courseRoutes.js
│   ├── productRoutes.js
│   └── orderRoutes.js
│
├── services/
│   ├── emailService.js
│   ├── notificationService.js
│   └── cloudinaryService.js
│
├── utils/
│   ├── generateToken.js
│   └── apiResponse.js
│
├── .env
├── .env.example
├── .gitignore
├── app.js
├── package.json
└── README.md
```

*Illustrative structure. Your actual implementation may differ.*

## 🗄️ Database Architecture

Nexora uses MongoDB to store and manage application data.

The database is designed around modular collections.

| Collection | Description |
|---|---|
| Users | User account information |
| Posts | Social media posts |
| Comments | Post comments |
| Messages | User conversations |
| Jobs | Employment opportunities |
| Courses | Educational content |
| Products | Marketplace products |
| Orders | Customer orders |
| Subscriptions | Subscription records |
| Transactions | Payment records |
| Reports | User and content reports |
| Notifications | User notifications |

Additional collections can be introduced as new Nexora modules are developed.

## 🔐 Authentication & Authorization

Nexora's backend is designed to support secure user authentication.

### Authentication Features

- User registration.
- User login.
- Password hashing.
- JWT-based authentication.
- Token verification.
- Protected API routes.
- Role-based access control.
- Account management.
- Email verification.

### Deactivation and deletion

Authenticated users can deactivate their account or request permanent deletion:

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/auth/account/deactivate` | POST | Deactivate after accepting the confirmation terms |
| `/api/auth/account/deletion-otp` | POST | Send an email verification code for deletion |
| `/api/auth/account/delete` | POST | Schedule deletion within a 30-day grace period |
| `/api/auth/account/reactivate` | POST | Reactivate from a short-lived, reactivation-only token |

Deactivated accounts cannot use standard authenticated API or Socket.IO access. A valid login returns a short-lived token that is accepted only by the reactivation endpoint. Expired deletion requests are removed by the hourly cleanup worker.

### Example Authentication Flow

```text
       USER
         |
         v
    LOGIN REQUEST
         |
         v
  AUTHENTICATION API
         |
         v
   VERIFY CREDENTIALS
         |
         v
    GENERATE JWT
         |
         v
   RETURN AUTH TOKEN
         |
         v
  ACCESS PROTECTED APIs
```

## 🔌 API Architecture

The backend exposes REST APIs for communication with the Nexora frontend.

Example API organization:

| Module | Example Endpoint | Method |
|---|---|---|
| Authentication | `/api/auth/register` | POST |
| Authentication | `/api/auth/login` | POST |
| Users | `/api/users/profile` | GET |
| Posts | `/api/posts` | GET |
| Posts | `/api/posts` | POST |
| Posts | `/api/social/posts/:id` | GET |
| Comments | `/api/social/posts/:id/comments/:commentId/like` | PUT |
| Comments | `/api/social/posts/:id/comments/:commentId/replies` | POST |
| Comments | `/api/social/posts/:id/comments/:commentId` | DELETE |
| Replies | `/api/social/posts/:id/comments/:commentId/replies/:replyId` | DELETE |
| Comments | `/api/comments` | POST |
| Messages | `/api/messages` | GET |
| Jobs | `/api/jobs` | GET |
| Courses | `/api/courses` | GET |
| Products | `/api/products` | GET |
| Orders | `/api/orders` | POST |

*These are illustrative endpoint conventions, not a guarantee that every route is currently implemented.*

Post comments support likes, threaded replies, and deletion. Comment authors and post authors can delete a comment; reply authors, the parent comment author, and post authors can delete a reply. Comment authors receive notifications for likes and replies, but not unlikes. Post and comment activity notifications store destination IDs so clients can open the post and, when available, the relevant comment or reply. Follow notifications link to the follower's profile. The authenticated post lookup enforces the post's visibility rules.

## ⚙️ Installation & Setup

Follow these steps to run the Nexora backend locally.

### Prerequisites

Install:

- Node.js
- npm
- MongoDB
- Git
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### 2. Navigate to the Backend

```bash
cd Nexora/server
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the server directory.

Example configuration:

```env
PORT=5000
NODE_ENV=development

MONGODB_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_jwt_secret

FRONTEND_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Add other environment variables only when their corresponding integrations are configured.

**Security:** Never commit your `.env` file, database credentials, API secrets, or private keys to GitHub.

### 5. Start the Development Server

Create the Team Nexora account once before the admin app begins sending feedback messages:

```bash
npm run create-system-user
```

Then start the API:

```bash
node server.js
```

### 6. Verify the Server

Open your browser or API testing tool and visit your configured backend health endpoint, if implemented.

Example:

```text
http://localhost:5000
```

### Vercel Serverless Deployment

Set the Vercel project root to `server` and add the required environment variables in the Vercel project settings. The included `vercel.json` routes requests to `server.js`, which exports the Express app for serverless execution.

MongoDB connections are cached across warm function invocations. The REST API can run on Vercel, but Socket.IO requires a persistent Node.js host or a separate Socket.IO deployment.

## 📡 Frontend Integration

The Nexora frontend communicates with the backend through HTTP requests.

Example API configuration:

```javascript
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

export default api;
```

For production, configure the appropriate backend URL through environment variables.

## ⚡ Real-Time Communication

The API uses Socket.IO for authenticated real-time chat events. The client connects to the same API host using its JWT. Deploy the API on a persistent Node.js host that supports long-lived WebSocket connections; serverless deployments may require a separate Socket.IO host.

## ☁️ External Integrations

The backend architecture supports integration with external services.

| Service | Purpose |
|---|---|
| Cloudinary | Image and video storage |
| Firebase | Push notifications |
| MongoDB Atlas | Cloud database hosting |
| Email Provider | Account verification and email notifications |
| Payment Gateway | Payment processing |

Integrations will be activated according to the requirements of each module.

## 🔒 Security Standards

Security is a fundamental priority in Nexora backend development.

Our security priorities include:

- Password hashing using bcrypt.
- JWT authentication.
- Role-based authorization.
- Input validation and sanitization.
- Protected API endpoints.
- Secure environment configuration.
- Rate limiting.
- Error handling.
- File upload validation.
- CORS configuration.
- Protection against unauthorized access.

## 🧪 Testing & Development

Recommended development practices:

1. Test APIs before frontend integration.
2. Validate request and response data.
3. Test authentication and authorization.
4. Handle errors consistently.
5. Monitor database queries.
6. Test file uploads.
7. Verify security permissions.
8. Document API changes.

## 🚀 Development Roadmap

- [x] Initial backend foundation.
- [x] Initial database connection.
- [ ] Complete authentication system.
- [ ] User profile APIs.
- [ ] Social networking APIs.
- [ ] Messaging infrastructure.
- [ ] Work and employment APIs.
- [ ] Learn and education APIs.
- [ ] Marketplace APIs.
- [ ] Business management APIs.
- [ ] Payment integrations.
- [ ] Notification system.
- [ ] Advanced security and optimization.
- [ ] Production deployment.

## 🌐 Scalability & Future Vision

The Nexora backend is intended to evolve into a scalable digital infrastructure.

Future development priorities include:

- Modular service architecture.
- Optimized database queries.
- Caching.
- Background processing.
- Improved API performance.
- Advanced monitoring.
- Cloud infrastructure.
- AI-powered services.
- Support for international expansion.

## 🏢 Developed By

**Riseup-Tech Software Company.**

Building innovative software and digital ecosystems.

- Website: https://www.riseuptech.com.np
- Email: mail@riseuptech.com.np
- Facebook: https://www.facebook.com/riseup.tech.2082
- LinkedIn: https://www.linkedin.com/company/riseup-tech-2025/

## 📄 License

Copyright © 2026 Riseup-Tech Software Company.

All rights reserved.

This is proprietary software. Redistribution, modification, or commercial use requires written authorization from the copyright holder.

---

<p align="center">
  <strong>NEXORA BACKEND</strong>
  <br/>
  Your World. Your Opportunities.
  <br/><br/>
  Powered by Riseup-Tech Software Company.
</p>