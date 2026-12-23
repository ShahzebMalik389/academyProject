

const Cards = (props) => {
  return (
    
      
      <div className="w-90 bg-white rounded-3xl shadow-xl overflow-hidden
      transform transition-all duration-500 hover:scale-105 hover:shadow-2xl group">

        {/* Image */}
        <div className="overflow-hidden">
          <img
            src={props.pic}
            alt="staff"
            className="w-full h-80  object-cover transition-transform duration-500 group-hover:scale-110"
          />
        </div>

        {/* Content */}
        <div className="p-6 text-center">
          <h2 className="text-2xl font-bold text-gray-800">
            {props.name}
          </h2>

          <p className="text-gray-500 mt-2">
            {props.edu}
          </p>

          <p className="text-sm text-gray-400 mt-3">
            {props.expert}
          </p>

          {/* Button */}
         
        </div>

      </div>

    
  )
}

export default Cards
