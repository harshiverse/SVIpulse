# SVIPulse - Campus Issue Management System

A comprehensive web application for reporting and managing campus infrastructure issues with real-time location tracking and heatmap visualization.

## 🎯 Overview

SVIPulse enables students to report campus issues (water, electricity, hygiene, etc.) and provides administrators with powerful tools to track, manage, and visualize issue patterns across campus through interactive heatmaps.

## ✨ Features

### 👨‍🎓 Student Portal
- **Issue Reporting**: Submit detailed issue reports with multiple location options
- **Flexible Location Input**: 
  - 📱 GPS location (mobile-optimized)
  - 🗺️ Interactive map selection
  - ✍️ Manual text description
- **Personal Dashboard**: View your reported issues and their status
- **Real-time Updates**: See issue status changes instantly

### 👨‍💼 Admin Panel
- **Issue Management**: Update issue status (Open → In Progress → Resolved)
- **Interactive Heatmaps**: Visualize issue density across campus
- **Advanced Filtering**: Filter by category, status, and time period
- **Campus-Bounded Maps**: Focused view of campus area only
- **Real-time Dashboard**: Live statistics and metrics

### 🔐 Authentication System
- **Role-Based Access**: Student and Admin roles with appropriate redirects
- **Multiple Login Options**: Email/password and Google Sign-in
- **Secure Session Management**: Firebase Authentication integration

## 🛠️ Technology Stack

- **Frontend**: Vanilla HTML5, CSS3, JavaScript (ES6+)
- **Backend**: Firebase (Firestore, Authentication)
- **Maps**: Google Maps API with Visualization Library
- **Styling**: Custom CSS with responsive design
- **Architecture**: Modular JavaScript with ES6 imports

## 📁 Project Structure

```
svipulse/
├── index.html              # Student portal
├── admin.html              # Admin dashboard
├── login.html              # Authentication page
├── css/
│   ├── style.css           # Student portal styles
│   └── admin.css           # Admin panel styles
├── js/
│   ├── firebase.js         # Firebase configuration
│   ├── auth.js             # Authentication logic
│   ├── authGuard.js        # Route protection
│   ├── issues.js           # Issue management & student features
│   ├── admin.js            # Admin panel functionality
│   └── role.js             # Role-based redirects
└── assets/
    └── icons/              # Application icons
```

## 🚀 Getting Started

### Prerequisites
- Modern web browser with JavaScript enabled
- Internet connection for Firebase and Google Maps APIs

### Installation
1. Clone the repository:
   ```bash
   git clone https://github.com/harshiverse/svipulse.git
   cd svipulse
   ```

2. Open `index.html` in a web browser or serve via a local web server:
   ```bash
   # Using Python
   python -m http.server 8000
   
   # Using Node.js
   npx serve .
   ```

3. Navigate to `http://localhost:8000`

### Configuration
The application is pre-configured with Firebase credentials. For production deployment:

1. Create a Firebase project at [Firebase Console](https://console.firebase.google.com)
2. Enable Authentication and Firestore
3. Update `js/firebase.js` with your Firebase configuration
4. Update Google Maps API key in HTML files

## 📱 Usage

### For Students
1. **Login**: Use email/password or Google Sign-in
2. **Report Issue**: 
   - Fill out the issue form
   - Choose location method:
     - Tap "Use Current Location" for GPS
     - Click on the map to drop a pin
     - Type a location description
3. **Track Issues**: View your submitted issues and their status

### For Administrators
1. **Login**: Use admin credentials
2. **Dashboard**: View real-time statistics
3. **Manage Issues**: Update status from the issues table
4. **Analyze Patterns**: Use heatmap filters to identify problem areas
5. **Monitor Campus**: Track issue trends over time

## 🗺️ Location System

SVIPulse features a sophisticated location handling system:

### Location Input Methods
- **GPS Location**: Mobile-first geolocation with campus bounds validation
- **Map Selection**: Click anywhere on the interactive campus map
- **Text Description**: Type location details (e.g., "near library entrance")

### Data Integrity
- Issues with coordinates appear on heatmaps
- Text-only locations are stored but don't affect spatial analysis
- Campus bounds validation ensures data quality
- Fallback options prevent submission failures

### Heatmap Features
- Real-time visualization of issue density
- Category and status filtering
- Campus-bounded view with zoom restrictions
- Automatic updates when new issues are reported

## 🔧 API Integration

### Firebase Services
- **Authentication**: User management and role-based access
- **Firestore**: Real-time database for issues and user data
- **Security Rules**: Proper data access controls

### Google Maps API
- **Maps JavaScript API**: Interactive map rendering
- **Geocoding API**: Address to coordinate conversion
- **Visualization Library**: Heatmap rendering

## 📊 Data Model

### Issue Document
```javascript
{
  title: "Water leak in hallway",
  description: "Large puddle forming near room 101",
  category: "Water",
  location: "Main building, first floor",
  locationSource: "map", // "gps" | "map" | "manual" | "text"
  status: "open", // "open" | "in_progress" | "resolved"
  geo: GeoPoint(30.530926, 76.671915), // Optional
  createdBy: "user-uid",
  createdByEmail: "student@example.com",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

### User Document
```javascript
{
  name: "John Doe",
  email: "john@example.com",
  role: "student", // "student" | "admin"
  createdAt: Timestamp
}
```

## 🎨 Design Features

### Responsive Design
- Mobile-first approach
- Adaptive layouts for all screen sizes
- Touch-friendly interface elements

### User Experience
- Clear visual feedback for all actions
- Intuitive navigation and workflows
- Accessibility considerations (ARIA labels, semantic HTML)

### Visual Design
- Clean, modern interface
- Consistent color scheme and typography
- Professional admin dashboard aesthetics

## 🔒 Security

- Firebase Authentication for secure user management
- Firestore security rules for data protection
- Role-based access control
- Input validation and sanitization
- Campus bounds validation for location data

## 🚀 Deployment

### Firebase Hosting (Recommended)
```bash
npm install -g firebase-tools
firebase login
firebase init hosting
firebase deploy
```

### Static Hosting
Upload all files to any static web hosting service (Netlify, Vercel, GitHub Pages, etc.)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue in the GitHub repository
- Contact the development team
- Check the documentation for common solutions

## 🔄 Version History

### v1.0.0 (Current)
- Initial release with core functionality
- Student issue reporting system
- Admin management dashboard
- Real-time heatmap visualization
- Multi-method location input system
- Firebase integration

## 🙏 Acknowledgments

- Firebase for backend services
- Google Maps for location services
- The campus community for feedback and testing

---

**SVIPulse** - Making campus infrastructure management efficient and transparent.