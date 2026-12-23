import { useState } from 'react';
import { Mail, Phone, MapPin, CheckCircle, Sparkles } from 'lucide-react';

export default function Contact() {
  const [name, setName] = useState('');
  const[lastName,setLastName]=useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [number,setNumber]=useState('')
  const [isSent, setIsSent] = useState(false);
    const [result, setResult] = useState("");
     const [gender, setGender] = useState("");
       const [city, setCity] = useState("");

 const handleSubmit = async (e)=>{
    e.preventDefault();
     setResult("Sending....");
    const formData = new FormData(e.target);

    try {
      const response = await fetch("https://api.web3forms.com/submit",{
        method: "POST",
        body: formData
      });

      const data = await response.json();
      if (data.success) {
        setResult("Form Submitted Successfully");
        e.target.reset();
        setName('');
        setLastName('');
        setEmail('');
        setMsg('');
        setCategory('');
        setCourse('');
      } else {
        setResult(data.message || "Failed to send message");
      }
    } catch (error) {
      setResult("An error occurred. Please try again.");
      console.error("Form submission error:", error);
    }
  }


  const courses = {
    IT: ["CIT","DIT","Web Design"],
    English: ["Begginers","Level 1","level 2","Level 3","Level 4","Special Grammer","PT","Special Conversition Class"],
  };
   const [category, setCategory] = useState("");
   const [course, setCourse] = useState("");

  return (
    <div className="space-y-12 py-4 max-w-6xl mx-auto">
      {/* Top Welcome Title */}
      <div className="text-center space-y-3">
        <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 border border-blue-100 px-3.5 py-1.5 text-xs font-bold text-blue-600">
          <Sparkles className="h-3.5 w-3.5" /> Admissions Desk Open
        </span>
        <h1 className="text-3xl md:text-4xl font-extrabold text-slate-800 tracking-tight">Connect with Us</h1>
        <p className="text-slate-500 max-w-md mx-auto text-sm leading-relaxed">
          Ask questions, request admissions assistance, or book a free orientation session.
        </p>
      </div>

      {/* Main grid section */}
      <div className="grid md:grid-cols-2 gap-10">
        {/* Branch Info / Hours */}
        <div className="space-y-6 flex flex-col justify-between">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6 flex-grow">
            <h3 className="text-xl font-bold text-slate-800 border-b border-slate-50 pb-2">Main Campus Contact</h3>

            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="h-10 w-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Our Location</p>
                  <p className="text-slate-700 text-sm font-semibold">Line Near Damam Hostel KingsHall School Building Board Bazar,Peshawar</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="h-10 w-10 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Phone className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Phone Contacts</p>
                  <p className="text-slate-700 text-sm font-semibold">+92 3130409812</p>
                </div>
              </div>

              <div className="flex gap-4">
                <div className="h-10 w-10 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Mail className="h-5 w-5" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Official Email</p>
                  <p className="text-slate-700 text-sm font-semibold">jundkhan43@gmail.com</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-100 p-5 rounded-2xl space-y-2 text-sm text-slate-600">
            <p className="font-bold text-slate-700">Office Timings:</p>
            <p>Monday - Friday: 08:00 AM - 08:30 PM</p>
            <p>Saturday - Sunday: 09:00 AM - 04:00 PM</p>
          </div>
        </div>

        {/* Contact Submission Form */}
        <div className="bg-white p-6 md:p-8 rounded-3xl border border-slate-100 shadow-xl relative flex flex-col justify-between">
          {isSent ? (
            <div className="text-center space-y-4 my-auto py-8">
              <div className="h-14 w-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="h-8 w-8" />
              </div>
              <h3 className="text-2xl font-bold text-slate-800">Your message is on the way!</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Thank you for your interest! One of our educational consultants will contact you shortly.
              </p>
              <button
                onClick={() => setIsSent(false)}
                className="mt-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold px-6 py-3 rounded-xl text-xs transition-all duration-200"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (

            
            <form onSubmit={handleSubmit} className="space-y-4" >
              <h3 className="text-xl font-bold text-slate-800 border-b border-slate-50 pb-2">Addmision Foam</h3>

              <div className="space-y-1">
                 <input type="hidden" name="access_key" value="0a62f855-d360-4c35-ac09-091b611e0369"/>
                <label className="text-xs font-bold text-slate-600">First Name</label>
                <input
                  type="text"
                  name="firstName"
                  required
                  placeholder="e.g. John Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
                />
              </div>
                 <label className="text-xs font-bold text-slate-600">Last Name</label>
                <input
                  type="text"
                  name="lastName"
                  required
                  placeholder="Last Name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
                />
             

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Email Address</label>
                <input
                  type="email"
                  name="email"
                  required
                  placeholder="john@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
                />
              </div>
               <div className="space-y-1">
                <label className="text-xs font-bold text-slate-600">Your Phone Number</label>
                <input
                  type="number"
                  name="number"
                  required
                  placeholder="Enter Phone Number"
                   value={number}
                   onChange={(e)=>setNumber(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
                />
              </div>
              
               
  

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">Course Type</label>
                  <select
                    name="category"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setCourse("");
                    }}
                    required
                    className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
                  >
                    <option value="">Select Course Type</option>
                    <option value="IT">IT</option>
                    <option value="English">English</option>
                  </select>
                </div>

                {category && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">Select Course</label>
                    <select
                      name="course"
                      value={course}
                      onChange={(e) => setCourse(e.target.value)}
                      required
                      className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
                    >
                      <option value="">Select Course</option>
                      {courses[category]?.map((courseOption, index) => (
                        <option key={index} value={courseOption}>
                          {courseOption}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
           <label className="text-xs font-bold text-slate-600" >Enter Your City</label>

      <input
        type="text"
        name='city'
        placeholder="Enter city name"
        value={city}
        onChange={(e) => setCity(e.target.value)}
         className="w-full px-4 py-2.5 border border-slate-200 bg-slate-50 rounded-xl focus:border-blue-500 text-sm focus:outline-none transition-all text-slate-700"
      />



              <div>
                 <h2 className='mb-2'>Select Gender</h2>
                  <label className='mr-5'>
        <input
        className='mr-2'
          type="radio"
          value="Male"
          checked={gender === "Male"}
          onChange={(e) => setGender(e.target.value)}
        />
        Male
      </label>

      <label>
        <input
        className='mr-2'
          type="radio"
          value="Female"
          checked={gender === "Female"}
          onChange={(e) => setGender(e.target.value)}
          />
          Female
            </label>
              </div>

              <button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all duration-200 text-sm shadow-md"
              >
                Send Admission Message
              </button>
               <span>{result}</span>
            </form>
          )}

        </div>
      </div>
    </div>
  );
}
