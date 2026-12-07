// components/PostSkeleton.js
export const PostSkeleton = () => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-4 animate-pulse">
      <div className="flex items-center mb-3">
        <div className="w-8 h-8 bg-gray-300 rounded-full"></div>
        <div className="ml-3">
          <div className="h-4 bg-gray-300 rounded w-20 mb-1"></div>
          <div className="h-3 bg-gray-300 rounded w-16"></div>
        </div>
      </div>
      <div className="h-4 bg-gray-300 rounded mb-2"></div>
      <div className="h-4 bg-gray-300 rounded w-3/4"></div>
      <div className="flex justify-between mt-4">
        <div className="h-6 bg-gray-300 rounded w-16"></div>
        <div className="h-6 bg-gray-300 rounded w-20"></div>
      </div>
    </div>
  );
};

