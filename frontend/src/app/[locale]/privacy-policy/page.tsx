'use client';

import React, { useState } from 'react';
import { ChevronDown, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default function PrivacyPolicyPage() {
  const [openSection, setOpenSection] = useState<number | null>(null);

  const toggleSection = (index: number) => {
    if (openSection === index) {
      setOpenSection(null);
    } else {
      setOpenSection(index);
    }
  };

  const policies = [
    {
      title: "1. Data We Collect",
      content: "From patients: your name, email, phone number, date of birth, emergency contact, the readings you enter (blood pressure, blood sugar and any lab results), your bookings and the notes you add to them, and a profile photo if you choose one. From doctors: name, email, phone number, specialty and RMDC number. We also record which doctors opened a patient's record and when, and which version of this policy you accepted. We do not ask for your national ID number."
    },
    {
      title: "2. How We Use Your Data",
      content: "We use your data to show you your own history, to let the doctors you choose see your readings, to manage bookings, and to send you emails about your account. We do not sell your data or use it for advertising."
    },
    {
      title: "3. Data Storage & Security",
      content: "Your data travels over an encrypted connection. Passwords are stored in a scrambled form that we cannot read. Your login is kept in a protected cookie that page scripts cannot read, and it is cancelled when you log out. No system is perfectly safe, so please use a password you do not use anywhere else."
    },
    {
      title: "4. Companies That Help Us",
      content: "We use Vercel to run the website, Render to run the server, Supabase to store the database and SendGrid to send emails. They process data for us, and their servers are outside Rwanda. If you choose Kinyarwanda or French, Google Translate translates the Home, About, Contact and Privacy Policy pages. Google Translate is not loaded on any page that shows your account or your health information."
    },
    {
      title: "5. Automated Risk Estimate",
      content: "When you save a reading, our software calculates an experimental risk estimate and stores it with the reading. We do not show it to you or your doctor, because it has not been clinically validated. Nothing on NephroSasa Rwanda is a medical diagnosis."
    },
    {
      title: "6. Doctor Access",
      content: "A doctor can open your record only after we have checked their RMDC number and you have shared a QR code or link with them. The code stops working after 24 hours. A doctor you have given access to keeps it until you remove them on the Share Record page, where you can also see when your record was opened. When you book a consultation, that doctor sees your name, email and booking notes. A small number of our administrators can access the database to run the service."
    },
    {
      title: "7. Your Rights and Deletion",
      content: "You can see and correct your details on your Profile page, and download your readings from Health History. To delete your account, use Delete my account on your Profile page. Our team then deletes your account, readings, bookings and photo. You can withdraw your consent at any time in the same way."
    },
    {
      title: "8. Data Retention",
      content: "We keep your account and readings for as long as your account is active. Data collected during the research testing phase of this project is kept for 3 months after the researcher's graduation and then destroyed, in line with ALU's ethics approval."
    },
    {
      title: "9. Contact",
      content: "For any questions about your data or this policy, please contact: i.pedro@alustudent.com"
    }
  ];

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="text-primary w-8 h-8" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-4 text-lg text-gray-600 dark:text-gray-400">
            What we keep, who can see it, and how to have it deleted. Last updated 29 December 2026.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 shadow-xl shadow-primary/5 rounded-2xl overflow-hidden border border-gray-100 dark:border-gray-700">
          <div className="divide-y divide-gray-100 dark:divide-gray-700">
            {policies.map((policy, index) => {
              const isOpen = openSection === index;
              return (
                <div key={index} className="transition-colors">
                  <button
                    onClick={() => toggleSection(index)}
                    className="w-full px-6 py-5 text-left flex justify-between items-center focus:outline-none hover:bg-gray-50 dark:hover:bg-gray-700/50"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white pr-4">
                      {policy.title}
                    </h3>
                    <div className={`flex-shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}>
                      <ChevronDown className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                    </div>
                  </button>
                  <div
                    className={`px-6 overflow-hidden transition-all duration-300 ease-in-out ${
                      isOpen ? 'max-h-[60rem] pb-5 opacity-100' : 'max-h-0 opacity-0'
                    }`}
                  >
                    <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
                      {policy.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-8 text-center">
          <Link href="/en" className="text-primary hover:text-primary-dark font-medium transition-colors">
            &larr; Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
