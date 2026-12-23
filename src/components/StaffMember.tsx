import React from 'react';
import Cards from './Cards';
import mohsin1 from '../assests/Mohsin-1.png'
import Sangar from '../assests/Sangar.PNG'
import Mansoor from '../assests/Mansoor1.png'
import Zohaib from '../assests/unknow1.png'
import Marwa from '../assests/Marwa-re.jpg'
import yasir from '../assests/Yasir1.png'
import Waheed from '../assests/Wheedullah1.png'
import Fareed from '../assests/Fareed1.png'
import Fawad from '../assests/logo11.png'



const StaffMember: React.FC = (props) => {

    const StaffData=[
        {
            pic:mohsin1,
            Name:'Engr.Mohsin Bangash',
            Eduction:"Ms AI.",
            Export:"IT Support Engineer."
        },
         {
            pic:Marwa,
              Name:'Miss Marwa Ibrahim',
            Eduction:"2nd Year Graduated",
            Export:"Addministator"

        },
        ,{
            pic:Fawad,
              Name:'Sir Fawad',
            Eduction:"BBA",
            Export:"General Manager"

        }
        ,{
            pic:Mansoor,
             Name:'Sir Mansoor Ahmad',
            Eduction:"Graduated: BS English",
            Export:"HOD"
        },{
             pic:yasir,
               Name:'Sir Yasir Ahmad',
            Eduction:"Graduated",
            Export:"EL Instructor"

        },{
            pic:Zohaib,
              Name:'Sir Zohaib Hassan',
            Eduction:"Graduated",
            Export:"EL Instructor"

        },
       
         {
            pic:Sangar,
              Name:'Sir Sangar Shirzed',
            Eduction:"2nd Year Graduated",
            Export:"EL Instuctor"

        },
         {
            pic:Waheed,
              Name:'Sir Waheed Ullah',
            Eduction:"2nd Year Graduated",
            Export:"EL Instuctor"

        },
         {
            pic:Fareed,
              Name:'Sir Farid Ullah',
            Eduction:"2nd Year Graduated",
            Export:"EL Instuctor"

        }
      ]

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-800">Staff Member</h1>
      <div className="parent">
        {StaffData.map((elem)=>{
    return<Cards name={elem.Name} edu={elem.Eduction} expert={elem.Export} pic={elem.pic}/>
})}
      </div>


     
    </div>
  );
};

export default StaffMember;