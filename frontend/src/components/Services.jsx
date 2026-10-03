import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, Landmark, IdCard, MessageSquare, Signal, TestTube, Lock } from 'lucide-react';
import ServiceCard from './ServiceCard';
import { useLanguage } from '../context/LanguageContext';

const Services = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  
  const servicesList = [
    {
      icon: TrendingUp,
      title: t('service1Title'),
      description: t('service1Desc'),
      isAvailable: true,
      onClick: () => navigate('/market-price')
    },
    {
      icon: Landmark,
      title: t('service2Title'),
      description: t('service2Desc'),
      isAvailable: true
    },
    {
      icon: IdCard,
      title: t('service3Title'),
      description: t('service3Desc'),
      isAvailable: false
    },
    {
      icon: MessageSquare,
      title: t('service4Title'),
      description: t('service4Desc'),
      isAvailable: false
    },
    {
      icon: Signal,
      title: t('service5Title'),
      description: t('service5Desc'),
      isAvailable: false
    },
    {
      icon: TestTube,
      title: t('service6Title'),
      description: t('service6Desc'),
      isAvailable: false
    },
    {
      icon: Lock,
      title: t('service7Title'),
      description: t('service7Desc'),
      isAvailable: false
    }
  ];

  return (
    <section className="services-section">
      <h2>{t('servicesTitle')}</h2>
      <div className="services-grid">
        {servicesList.map((service, index) => (
          <ServiceCard 
            key={index} 
            icon={service.icon} 
            title={service.title} 
            description={service.description} 
            isAvailable={service.isAvailable} 
            availableText={t('availableNow')} 
            comingSoonText={t('comingSoon')} 
            onClick={service.onClick}
          />
        ))}
      </div>
    </section>
  );
};

export default Services;
