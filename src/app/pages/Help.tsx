import {
  HelpCircle,
  Camera,
  MapPin,
  Users,
  Shield,
  Zap,
  Book,
  Video,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../components/ui/accordion";

export function Help() {
  const features = [
    {
      icon: Camera,
      title: "Face Recognition",
      description:
        "Advanced AI-powered face recognition captures 100 frames for accurate identification",
      color: "bg-purple-100 text-purple-600",
    },
    {
      icon: MapPin,
      title: "GPS Validation",
      description:
        "Prevents proxy attendance by validating location within campus radius (500m)",
      color: "bg-blue-100 text-blue-600",
    },
    {
      icon: Shield,
      title: "Secure & Reliable",
      description:
        "Multiple validation layers ensure authentic attendance marking",
      color: "bg-green-100 text-green-600",
    },
    {
      icon: Zap,
      title: "Real-time Processing",
      description:
        "Instant face recognition and emotion detection with voice feedback",
      color: "bg-orange-100 text-orange-600",
    },
  ];

  const faqs = [
    {
      question: "How does face recognition work?",
      answer:
        "During registration, the system captures 100 frames of your face with red annotations to ensure proper facial data collection. This creates a unique facial signature for accurate recognition during attendance.",
    },
    {
      question: "What is GPS validation?",
      answer:
        "GPS validation ensures that attendance can only be marked when you are physically present within the campus radius (500 meters). This prevents proxy attendance from remote locations.",
    },
    {
      question: "How accurate is emotion detection?",
      answer:
        "The system uses AI to detect facial expressions and categorizes emotions as happy, neutral, or sad. This helps teachers monitor student well-being and classroom engagement.",
    },
    {
      question: "What happens if face recognition fails?",
      answer:
        "If recognition fails, ensure good lighting, face the camera directly, and remove any obstructions. You can also re-register your face if needed.",
    },
    {
      question: "Can I mark attendance from home?",
      answer:
        "No. The GPS validation system requires you to be within the campus radius. This prevents proxy attendance and ensures physical presence.",
    },
    {
      question: "How do I register a new user?",
      answer:
        "Go to Register User, fill in the user details, start the camera, and begin registration. Hold still for 100 frames while the system captures your face data.",
    },
    {
      question: "What is the time limit for being marked present?",
      answer:
        "You are marked Present if you arrive by 9:00 AM, Late if between 9:00-9:15 AM, and the system tracks all late arrivals for reporting.",
    },
    {
      question: "How do I export attendance records?",
      answer:
        "Go to View Attendance, apply any filters you need, and click the 'Export CSV' button to download all records.",
    },
  ];

  const quickGuides = [
    {
      title: "Register a New User",
      steps: [
        "Navigate to 'Register User' from the sidebar",
        "Fill in name, email, and department",
        "Click 'Start Camera' and position face in center",
        "Click 'Start Registration' and hold still",
        "Wait for 100 frames to be captured (progress shown on screen)",
        "User is automatically registered with face data",
      ],
    },
    {
      title: "Take Attendance",
      steps: [
        "Navigate to 'Take Attendance'",
        "Click 'Check Location' to validate GPS",
        "Ensure you are within campus radius",
        "Click 'Start Camera'",
        "Click 'Mark Attendance'",
        "Face the camera for recognition",
        "System marks attendance with status and emotion",
      ],
    },
    {
      title: "Bulk Import Users",
      steps: [
        "Prepare a CSV file with format: name,email,department",
        "Navigate to 'Bulk Import CSV'",
        "Click to upload or drag and drop CSV file",
        "Review the file details",
        "Click 'Import Users'",
        "Check results for success/failure count",
      ],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Help & Support</h1>
        <p className="text-gray-600 mt-1">
          Learn how to use the Face Recognition Attendance System
        </p>
      </div>

      {/* Features */}
      <div>
        <h2 className="text-xl font-semibold mb-4">Key Features</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <Card key={feature.title} className="border-purple-100">
                <CardContent className="p-6">
                  <div className={`w-12 h-12 rounded-lg ${feature.color} flex items-center justify-center mb-4`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="font-semibold mb-2">{feature.title}</h3>
                  <p className="text-sm text-gray-600">{feature.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Quick Guides */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Book className="w-5 h-5" />
            Quick Start Guides
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {quickGuides.map((guide, index) => (
            <div key={index}>
              <h3 className="font-semibold text-lg mb-3">{guide.title}</h3>
              <ol className="space-y-2">
                {guide.steps.map((step, stepIndex) => (
                  <li key={stepIndex} className="flex gap-3">
                    <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center text-sm font-semibold">
                      {stepIndex + 1}
                    </span>
                    <span className="text-gray-700">{step}</span>
                  </li>
                ))}
              </ol>
              {index < quickGuides.length - 1 && (
                <div className="border-t border-purple-100 mt-6" />
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* FAQs */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5" />
            Frequently Asked Questions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((faq, index) => (
              <AccordionItem key={index} value={`item-${index}`}>
                <AccordionTrigger className="text-left">
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-gray-600">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      {/* System Requirements */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle>System Requirements</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3">Hardware Requirements</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li className="flex items-start gap-2">
                  <Camera className="w-4 h-4 mt-0.5 text-purple-600" />
                  <span>Webcam or front-facing camera</span>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 mt-0.5 text-purple-600" />
                  <span>GPS-enabled device</span>
                </li>
                <li className="flex items-start gap-2">
                  <Zap className="w-4 h-4 mt-0.5 text-purple-600" />
                  <span>Stable internet connection</span>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Browser Compatibility</h4>
              <ul className="space-y-2 text-sm text-gray-600">
                <li>✓ Chrome (recommended)</li>
                <li>✓ Firefox</li>
                <li>✓ Safari</li>
                <li>✓ Edge</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Video Tutorials */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="w-5 h-5" />
            Video Tutorials
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-3 gap-4">
            {["Getting Started", "Face Registration", "Taking Attendance"].map(
              (title) => (
                <div
                  key={title}
                  className="aspect-video bg-gradient-to-br from-purple-100 to-purple-200 rounded-lg flex items-center justify-center"
                >
                  <div className="text-center">
                    <Video className="w-8 h-8 mx-auto mb-2 text-purple-600" />
                    <p className="text-sm font-medium text-purple-900">{title}</p>
                    <p className="text-xs text-purple-600 mt-1">Coming Soon</p>
                  </div>
                </div>
              )
            )}
          </div>
        </CardContent>
      </Card>

      {/* Support Contact */}
      <Card className="border-purple-100 bg-gradient-to-br from-purple-50 to-white">
        <CardContent className="p-6 text-center">
          <Users className="w-12 h-12 mx-auto mb-4 text-purple-600" />
          <h3 className="font-semibold text-lg mb-2">Need More Help?</h3>
          <p className="text-gray-600 mb-4">
            Contact your system administrator or IT support for additional assistance
          </p>
          <p className="text-sm text-gray-500">
            Support: support@facecheck.edu • Hours: Mon-Fri 9AM-5PM
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
