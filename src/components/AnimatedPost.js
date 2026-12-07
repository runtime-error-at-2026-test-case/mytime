// components/AnimatedPost.js
import { motion } from 'framer-motion';

const AnimatedPost = ({ children, delay = 0, postId }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        duration: 0.4,
        delay: delay * 0.08,
        ease: [0.25, 0.1, 0.25, 1] // Smooth ease-out
      }}
      whileHover={{
        y: -2,
        transition: { duration: 0.2 }
      }}
      className="glass p-6 rounded-2xl mb-4 border border-nebula-500/30 hover:shadow-lg transition-all duration-200"
      layout // Smooth layout animations if content changes
    >
      {children}
    </motion.div>
  );
};

export default AnimatedPost;