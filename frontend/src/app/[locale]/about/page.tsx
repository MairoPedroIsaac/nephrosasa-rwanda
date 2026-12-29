'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { Heart, Target, Eye, ArrowLeft, ArrowRight } from 'lucide-react';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';

export default function AboutPage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const teamMembers = [
    {
      name: 'Dr. Grace Mukamana',
      role: 'Chief Medical Officer',
      image: '/images/doctors/doctor-2.jpg',
      bio: 'Over 15 years of experience in healthcare technology and patient care.',
    },
    {
      name: 'Dr. Jean-Paul Nsengimana',
      role: 'Lead Healthcare Consultant',
      image: '/images/doctors/doctor-3.jpg',
      bio: 'Specialist in digital health transformation across East Africa.',
    },
    {
      name: 'Dr. Sarah Uwimana',
      role: 'Head of AI & Analytics',
      image: '/images/doctors/doctor-1.jpg',
      bio: 'PhD in Machine Learning applied to healthcare diagnostics.',
    },
    {
      name: 'Dr. Eric Habimana',
      role: 'Patient Experience Director',
      image: '/images/doctors/doctor-4.jpg',
      bio: 'Focused on creating accessible healthcare solutions for all Rwandans.',
    },
  ];

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % teamMembers.length);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + teamMembers.length) % teamMembers.length);
  };


  return (
    <div className="bg-white dark:bg-gray-900 transition-colors">
      {/* Hero Section */}
      <section className="relative h-[500px] overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/others/about.jpg"
            alt="NephroSasa Rwanda Team"
            fill
            className="object-cover"
            priority
          />
        </div>
        <div className="absolute inset-0 bg-black/40 z-0"></div>
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center">
          <div className="max-w-3xl text-white">
            <h1 className="text-5xl lg:text-6xl font-bold mb-6">
              Monitoring Your Kidneys.
              <span className="block mt-2">Before It's Too Late.</span>
            </h1>
            <p className="text-xl text-blue-100">
              We're on a mission to detect silent kidney decline early in Rwandan adults with hypertension or Type 2 diabetes.
            </p>
          </div>
        </div>
      </section>

      {/* Mission, Vision, Values */}
      <section className="py-20 bg-gray-50 dark:bg-gray-800 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Mission */}
            <Card className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-200">
                  <Target size={28} className="text-white" />
                </div>
              </div>
              <h3 className="text-2xl font-bold mb-4">Our Mission</h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                To help people follow their blood pressure, blood sugar and lab results over time, and share them with a nephrologist before Stage 4 or 5 Chronic Kidney Disease.
              </p>
            </Card>

            {/* Vision */}
            <Card className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-cyan-400 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-200">
                  <Eye size={28} className="text-white" />
                </div>
              </div>
              <h3 className="text-2xl font-bold mb-4">Our Vision</h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                A Rwanda where no hypertensive or diabetic patient reaches end-stage kidney failure silently, avoiding catastrophic dialysis costs through affordable prevention.
              </p>
            </Card>

            {/* Values */}
            <Card className="text-center">
              <div className="flex justify-center mb-6">
                <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200">
                  <Heart size={28} className="text-white" />
                </div>
              </div>
              <h3 className="text-2xl font-bold mb-4">Our Values</h3>
              <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                Privacy first. Patient empowerment. Innovation for impact. Building trust through transparency and security in everything we do.
              </p>
            </Card>
          </div>
        </div>
      </section>

      {/* Story Section */}
      <section className="py-20 bg-white dark:bg-gray-900 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="relative h-96 lg:h-[500px]">
              <Image
                src="/images/others/about-3.jpg"
                alt="Healthcare in Rwanda"
                fill
                className="object-cover rounded-2xl shadow-2xl"
              />
            </div>
            <div>
              <span className="text-accent font-semibold text-sm uppercase tracking-wider">Our Story</span>
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white mt-4 mb-6">
                Born from Personal Experience
              </h2>
              <div className="space-y-4 text-gray-600 dark:text-gray-400 leading-relaxed">
                <p>
                  NephroSasa Rwanda was founded after a startling realization: over 240 new advanced Chronic Kidney Disease cases appear annually across Rwanda's referral hospitals, typically affecting adults in their most productive years.
                </p>
                <p>
                  We discovered that blood pressure and blood sugar readings were regularly captured at district NCD clinics, but no system analyzed these readings longitudinally over time. Patients were reaching irreversible Stage 5 kidney failure silently.
                </p>
                <p>
                  To solve this, we combined unified longitudinal health records with remote nephrologist consultations.
                </p>
                <p className="font-semibold text-gray-900 dark:text-white">
                  Seeing readings over time can help patients and doctors act earlier.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Team Section */}
      <section className="py-20 bg-gray-50 dark:bg-gray-800 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <span className="text-accent font-semibold text-sm uppercase tracking-wider">Our Team</span>
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mt-4 mb-6">Led by Healthcare Experts</h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
              Our team combines deep healthcare expertise with cutting-edge technology skills
            </p>
          </div>
          <div className="relative max-w-4xl mx-auto">
            <Card className="overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center p-8">
                <div className="relative h-80">
                  <Image
                    src={teamMembers[currentSlide].image}
                    alt={teamMembers[currentSlide].name}
                    fill
                    className="object-cover rounded-xl"
                  />
                </div>
                <div>
                  <h3 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                    {teamMembers[currentSlide].name}
                  </h3>
                  <p className="text-accent font-semibold mb-4">
                    {teamMembers[currentSlide].role}
                  </p>
                  <p className="text-gray-600 dark:text-gray-400 leading-relaxed">
                    {teamMembers[currentSlide].bio}
                  </p>
                </div>
              </div>
            </Card>
            <div className="flex justify-center items-center gap-4 mt-8">
              <button onClick={prevSlide} className="p-3 rounded-full bg-white dark:bg-gray-900 transition-colors shadow-lg hover:bg-gray-100 dark:bg-gray-700 transition-colors">
                <ArrowLeft size={24} className="text-primary" />
              </button>
              <div className="flex gap-2">
                {teamMembers.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentSlide(index)}
                    className={`w-3 h-3 rounded-full transition-all ${
                      index === currentSlide ? 'bg-primary w-8' : 'bg-gray-300 dark:bg-gray-700'
                    }`}
                  />
                ))}
              </div>
              <button onClick={nextSlide} className="p-3 rounded-full bg-white dark:bg-gray-900 transition-colors shadow-lg hover:bg-gray-100 dark:bg-gray-700 transition-colors">
                <ArrowRight size={24} className="text-primary" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Partners Section */}
      <section className="py-20 bg-white dark:bg-gray-900 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">Aligned with Rwanda's Vision 2050</h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
              How our work fits Rwanda's digital health goals
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <Card className="text-center">
              <h4 className="font-bold text-lg mb-2 dark:text-white">Ministry of Health</h4>
              <p className="text-gray-600 dark:text-gray-400">Sets the digital health plans we follow</p>
            </Card>
            <Card className="text-center">
              <h4 className="font-bold text-lg mb-2 dark:text-white">Rwanda Biomedical Center</h4>
              <p className="text-gray-600 dark:text-gray-400">Leads the country's work on non-communicable diseases</p>
            </Card>
            <Card className="text-center">
              <h4 className="font-bold text-lg mb-2 dark:text-white">RISA</h4>
              <p className="text-gray-600 dark:text-gray-400">Leads Rwanda's digital government services</p>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-20 overflow-hidden" style={{background: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 50%, #1d4ed8 100%)'}}>
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">Join Us in Transforming Healthcare</h2>
          <p className="text-xl text-blue-100 mb-8">
            Whether you're a patient or a healthcare provider, be part of Rwanda's digital health revolution
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" className="bg-white/20 backdrop-blur-sm border-2 border-white text-white hover:bg-white/30 font-semibold">
              Get Started Today
            </Button>
            <Button size="lg" variant="outline" className="border-2 border-white text-white hover:bg-white/20 font-semibold">
              Contact Our Team
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}