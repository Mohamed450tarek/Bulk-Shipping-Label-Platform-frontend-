 import { AppLayout } from '@/components/layout/AppLayout';
import { motion } from 'framer-motion';
import { UploadCloud, FileCheck2, Truck, Download, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

// Helper component for the 3D cube icon
const CubeIcon = () => (
  <motion.div
    className="w-20 h-20 mx-auto mb-8 relative"
    style={{ perspective: '1000px' }}
    whileHover={{ rotateY: 180, transition: { duration: 0.7 } }}
  >
    <div className="w-full h-full relative" style={{ transformStyle: 'preserve-3d' }}>
      {/* Front Face */}
      <div className="absolute w-full h-full bg-primary rounded-2xl flex items-center justify-center shadow-lg" style={{ transform: 'translateZ(40px)' }}>
        <UploadCloud className="w-10 h-10 text-primary-foreground" />
      </div>
      {/* Back Face */}
      <div className="absolute w-full h-full bg-secondary rounded-2xl flex items-center justify-center shadow-lg" style={{ transform: 'rotateY(180deg) translateZ(40px)' }}>
        <Download className="w-10 h-10 text-secondary-foreground" />
      </div>
    </div>
  </motion.div>
);

const Index = () => {
  const steps = [
    { icon: UploadCloud, title: 'Upload CSV', desc: 'Import your order data seamlessly.' },
    { icon: FileCheck2, title: 'Review & Validate', desc: 'Automatically verify addresses.' },
    { icon: Truck, title: 'Select Shipping', desc: 'Choose the best carriers & rates.' },
    { icon: Download, title: 'Purchase & Print', desc: 'Download all your labels instantly.' },
  ];

  return (
    <AppLayout>
      <div className="p-4 sm:p-8 max-w-7xl mx-auto">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center py-12 md:py-20"
        >
          <CubeIcon />
          <h1 className="text-4xl md:text-5xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-foreground to-foreground/70 mb-4">
            Welcome to New Gate
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8 font-semibold">
            The simplest way to bulk-purchase shipping labels. Upload your orders, select carriers, and print labels in minutes.
          </p>
          <Link to="/create">
            <Button size="lg" className="group text-lg px-8 py-6 gap-2 shadow-lg shadow-primary/20 transition-all duration-300 hover:shadow-xl hover:shadow-primary/30">
              Start Creating Labels
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </Button>
          </Link>
        </motion.div>

        {/* How it Works Section */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          transition={{ staggerChildren: 0.2 }}
          className="py-12 md:py-16"
        >
          <h2 className="text-3xl font-bold text-foreground text-center mb-12">
            A Simple, Four-Step Process
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((item, index) => (
              <motion.div
                key={index}
                variants={{
                  hidden: { opacity: 0, y: 30 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } }
                }}
                className="bg-card/50 border border-border/50 rounded-xl p-6 text-center transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:-translate-y-1"
              >
                <div className="w-12 h-12 mx-auto mb-5 rounded-lg bg-primary/10 flex items-center justify-center border border-primary/20">
                  <item.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-lg font-semibold text-foreground mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </AppLayout>
  );
};

export default Index;
