'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { register } from '@/lib/auth';
import { ArrowRight, QrCode, Shield, Smartphone, Check, User, CreditCard, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { t } from '@/lib/i18n';

export default function PatientRegistrationPage() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    // Step 1
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    passwordConfirm: '',
    
    // Step 2
    dateOfBirth: '',
    emergencyContact: '',
    emergencyPhone: '',
    acceptTerms: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  const scrollToForm = () =>
    document.getElementById('registration-form-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (step === 1) {
      if (formData.password !== formData.passwordConfirm) {
        setError(t('Passwords do not match'));
        scrollToForm();
        return;
      }
      setStep(2);
      return;
    }

    setLoading(true);
    const result = await register('patient', {
      email: formData.email,
      password: formData.password,
      first_name: formData.firstName,
      last_name: formData.lastName,
      phone_number: formData.phone,
      date_of_birth: formData.dateOfBirth,
      emergency_contact_name: formData.emergencyContact,
      emergency_contact_phone: formData.emergencyPhone,
      accept_terms: formData.acceptTerms,
    });
    scrollToForm();
    if (result.success) {
      setSuccessMsg(t('Account created. We sent you an email to confirm your address.'));
      setTimeout(() => window.location.assign('/en/patient/dashboard'), 2500);
    } else {
      setError(result.error);
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step > 1) setStep(step - 1);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-gray-50 dark:bg-gray-900 transition-colors">
      {/* Left Side - Hero Image (55%) */}
      <div className="hidden lg:block lg:w-[55%] relative min-h-screen">
        {/* Background Image */}
        <div className="absolute inset-0 z-0">
          <Image
            src="/images/registeration/registeration-image.jpg"
            alt={t('Healthcare professional in Rwanda - NephroSasa Rwanda')}
            fill
            priority
            className="object-cover object-[center_25%]"
            quality={100}
            sizes="55vw"
          />
          <div className="absolute inset-0 bg-black/40 z-0"></div>
        </div>
        
        {/* Content Overlay */}
        <div className="relative z-10 h-full flex flex-col p-6 md:p-8 lg:p-12 text-white">
          {/* Main Hero Content - Desktop */}
          <div className="hidden lg:flex flex-1 flex-col justify-center max-w-xl mx-auto w-full">
            <div className="mb-8 lg:mb-12">
              <h2 className="text-3xl lg:text-4xl font-bold mb-6 leading-tight">
                {t('Your Health Journey')}
                <span className="block text-white mt-2">{t('Starts Here')}</span>
              </h2>
            </div>

            {/* Patient Benefits Grid */}
            <div className="space-y-4 mb-8">
              <div className="bg-white/15 backdrop-blur-sm p-4 rounded-xl border border-white/25">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-white/25 rounded-lg">
                    <QrCode size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white mb-1">{t('Share with a QR Code')}</h3>
                    <p className="text-white/80 text-sm">
                      {t('Show it to your doctor when you choose')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/15 backdrop-blur-sm p-4 rounded-xl border border-white/25">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-white/25 rounded-lg">
                    <Shield size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white mb-1">{t('Complete Privacy Control')}</h3>
                    <p className="text-white/80 text-sm">
                      {t('You decide who sees your records')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white/15 backdrop-blur-sm p-4 rounded-xl border border-white/25">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-white/25 rounded-lg">
                    <CreditCard size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-white mb-1">{t('Always Free for Patients')}</h3>
                    <p className="text-white/80 text-sm">
                      {t('No hidden fees, ever')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Trust Indicators */}
            <div className="border-t border-white/25 pt-6">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-sm text-white/90">{t('Encrypted connection')}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full"></div>
                  <span className="text-sm text-white/90">{t('Free for patients')}</span>
                </div>
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full border border-white/30">
                  <div className="flex items-center gap-2">
                    <Check size={14} className="text-white" />
                    <span className="text-sm font-medium">{t('You choose who sees your record')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Mobile-only content */}
          <div className="lg:hidden flex-1 flex flex-col items-center justify-center pt-8">
            <div className="grid grid-cols-1 gap-4 mb-8 w-full max-w-xs mx-auto">
              <div className="bg-white/20 backdrop-blur-sm p-4 rounded-xl border border-white/30">
                <div className="flex flex-col items-center text-center">
                  <div className="p-2 bg-white/25 rounded-lg mb-2">
                    <QrCode size={20} className="text-white" />
                  </div>
                  <h3 className="font-bold text-white text-sm mb-1">{t('Share with a QR Code')}</h3>
                  <p className="text-white/90 text-xs">
                    {t('Show it to your doctor when you choose')}
                  </p>
                </div>
              </div>

              <div className="bg-white/20 backdrop-blur-sm p-4 rounded-xl border border-white/30">
                <div className="flex flex-col items-center text-center">
                  <div className="p-2 bg-white/25 rounded-lg mb-2">
                    <Shield size={20} className="text-white" />
                  </div>
                  <h3 className="font-bold text-white text-sm mb-1">{t('Complete Privacy Control')}</h3>
                  <p className="text-white/90 text-xs">
                    {t('You decide who sees your records')}
                  </p>
                </div>
              </div>

              <div className="bg-white/20 backdrop-blur-sm p-4 rounded-xl border border-white/30">
                <div className="flex flex-col items-center text-center">
                  <div className="p-2 bg-white/25 rounded-lg mb-2">
                    <CreditCard size={20} className="text-white" />
                  </div>
                  <h3 className="font-bold text-white text-sm mb-1">{t('Always Free for Patients')}</h3>
                  <p className="text-white/90 text-xs">
                    {t('No hidden fees, ever')}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM SECTION for Mobile */}
          <div className="lg:hidden mt-auto pb-6">
            <div className="flex flex-col items-center">
              <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full border border-white/30 mb-4">
                <div className="flex items-center gap-2">
                  <Check size={14} className="text-white" />
                  <span className="text-sm font-medium">{t('You choose who sees your record')}</span>
                </div>
              </div>
              
              <div className="flex items-center justify-center gap-3">
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                  <span className="text-xs text-white/90">{t('Free')}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                  <span className="text-xs text-white/90">{t('Encrypted connection')}</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-1.5 h-1.5 bg-green-400 rounded-full"></div>
                  <span className="text-xs text-white/90">{t('You stay in control')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Registration Form (45%) */}
      <div className="lg:w-[45%] flex items-start justify-center pt-12 lg:pt-24 p-6 sm:p-8 lg:p-14 bg-white dark:bg-gray-800 transition-colors relative">
        <div id="registration-form-container" className="w-full max-w-lg">
          {/* Mobile Header - CENTERED ICON LIKE LOGIN */}
          <div className="lg:hidden mb-10">
            <div className="flex flex-col items-center text-center mb-8">
              {/* Centered Blue Icon Container - MATCHED TO LOGIN (mb-3) */}
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-3">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                  <User className="text-white" size={24} />
                </div>
              </div>
              
              {/* Text Content */}
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3">
                {t('Patient Registration')}
              </h2>
              <p className="text-gray-600 dark:text-gray-400 text-lg">
                {t('Create your NephroSasa account')}
              </p>
            </div>
          </div>

          {/* Desktop Header */}
          <div className="hidden lg:block mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-white mb-4">
              {t('Patient Registration')}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-lg">
              {t('Create your NephroSasa account')}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="mb-8">
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('Step')}{' '}{step}{' '}{t('of 2')}</span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {step === 1 && t('Personal Info')}
                {step === 2 && t('Birth date & emergency contact')}
              </span>
            </div>
            <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${(step / 2) * 100}%` }}
              ></div>
            </div>
          </div>

          {/* Form Header */}
          <div className="mb-8">
            <h3 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white mb-2">
              {step === 1 && t('Create Your Account')}
              {step === 2 && t('Almost done')}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">
              {step === 1 && t('Enter your personal information to get started')}
              {step === 2 && t('Tell us your date of birth and who to call in an emergency')}
            </p>
          </div>

          {/* Success Handler */}
          {successMsg && (
            <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-r-lg shadow-sm mb-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-green-800">
                    {successMsg}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Error Handler */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-r-lg shadow-sm mb-6">
              <div className="flex items-center">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3">
                  <p className="text-sm font-medium text-red-800">
                    {error}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Registration Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Step 1: Personal Information */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t('First Name *')}
                    </label>
                    <input
                      id="firstName"
                      type="text"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                      placeholder="John"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t('Last Name *')}
                    </label>
                    <input
                      id="lastName"
                      type="text"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                      placeholder="Doe"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('Email Address *')}
                  </label>
                  <div className="relative">
                    <div className="absolute left-1 top-1 bottom-1 w-12 flex items-center justify-center bg-gray-50 dark:bg-gray-900 rounded-l-xl pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('Phone Number *')}
                  </label>
                  <div className="relative">
                    <div className="absolute left-1 top-1 bottom-1 w-12 flex items-center justify-center bg-gray-50 dark:bg-gray-900 rounded-l-xl pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    </div>
                    <input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                      placeholder="078 123 4567"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('Password *')}
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                      placeholder={t('Enter your password')}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-400"
                    >
                      {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="passwordConfirm" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('Confirm Password *')}
                  </label>
                  <div className="relative">
                    <input
                      id="passwordConfirm"
                      type={showPasswordConfirm ? "text" : "password"}
                      value={formData.passwordConfirm}
                      onChange={(e) => setFormData({ ...formData, passwordConfirm: e.target.value })}
                      className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                      placeholder={t('Confirm your password')}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                      className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-400"
                    >
                      {showPasswordConfirm ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Date of birth, emergency contact and terms */}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <label htmlFor="dateOfBirth" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('Date of Birth *')}
                  </label>
                  <input
                    id="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200"
                    required
                  />
                </div>

                <div>
                  <label htmlFor="emergencyContact" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('Emergency Contact Name *')}
                  </label>
                  <input
                    id="emergencyContact"
                    type="text"
                    value={formData.emergencyContact}
                    onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    placeholder={t('Full name')}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="emergencyPhone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t('Emergency Contact Phone *')}
                  </label>
                  <input
                    id="emergencyPhone"
                    type="tel"
                    value={formData.emergencyPhone}
                    onChange={(e) => setFormData({ ...formData, emergencyPhone: e.target.value })}
                    className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-900 border border-gray-300 dark:border-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-primary/30 focus:border-primary dark:focus:border-primary transition-all duration-200 placeholder:text-gray-400 dark:placeholder:text-gray-500"
                    placeholder="078 123 4567"
                    required
                  />
                </div>

                <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                  <div className="flex items-start gap-3">
                    <input
                      id="acceptTerms"
                      type="checkbox"
                      checked={formData.acceptTerms}
                      onChange={(e) => setFormData({ ...formData, acceptTerms: e.target.checked })}
                      className="mt-1 w-4 h-4 text-primary border-gray-300 rounded focus:ring-primary/30"
                      required
                    />
                    <label htmlFor="acceptTerms" className="text-sm text-gray-700 dark:text-gray-300">
                      {t('I agree to the')}{' '}
                      <Link href="/en/privacy-policy" target="_blank" className="text-primary font-medium hover:text-primary-dark">
                        {t('Privacy Policy')}
                      </Link>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="flex gap-4 pt-6">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="flex-1 border border-gray-300 text-gray-700 dark:text-gray-300 font-medium py-3 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  {t('Back')}
                </button>
              )}
              
              {step < 2 ? (
                <button
                  key="continue"
                  type="submit"
                  className="flex-1 bg-primary text-white font-medium py-3 rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {t('Continue')}
                  <ArrowRight className="inline-block ml-2" size={18} />
                </button>
              ) : (
                <button
                  key="create"
                  type="submit"
                  disabled={loading || !formData.acceptTerms}
                  className="flex-1 bg-primary text-white font-medium py-3 rounded-xl hover:bg-primary-dark transition-colors disabled:opacity-70"
                >
                  {loading ? (
                    <span className="flex items-center justify-center">
                      <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                      {t('Creating Account...')}
                    </span>
                  ) : (
                    <>{t('Create Account')}</>
                  )}
                </button>
              )}
            </div>
          </form>

          {/* Already have account */}
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <p className="text-center text-gray-600 dark:text-gray-400">
              {t('Already have an account?')}{' '}
              <Link href="/en/login" className="text-primary font-medium hover:text-primary-dark">
                {t('Sign in here')}
              </Link>
            </p>
          </div>

          {/* Security Assurance */}
          <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-center gap-3 mb-2">
              <div className="p-2 bg-gray-100 rounded-lg">
                <Shield size={16} className="text-gray-600 dark:text-gray-400" />
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                {t('Your details are sent over an encrypted connection')}
              </p>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
              {t('The privacy policy says what we keep and why')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}