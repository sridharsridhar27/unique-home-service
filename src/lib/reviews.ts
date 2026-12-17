/**
 * Customer reviews copied word for word from the business's Google profile (Dec 2026).
 * Do not edit the text — spelling, punctuation and emoji are the reviewers' own.
 * Only the Google page furniture (reaction counts, "Services" chips) was left out.
 */

export const GOOGLE_RATING = { score: 4.8, count: 207 };
/** the business on Google Maps, opened straight on its Reviews tab */
export const GOOGLE_REVIEWS_URL =
  "https://www.google.com/maps/place/Unique+Home+Service/@12.4916746,78.5629737,17z/data=!4m8!3m7!1s0x3bac5349a7fc94d9:0xcf66388e7b6e749b!8m2!3d12.4916746!4d78.5629737!9m1!1b1!16s%2Fg%2F11xmx6wpgb?entry=ttu";

/** what the review is about — labels live in content (reviews.tags) */
export type ReviewTag = "deepClean" | "cleaning" | "bathroom" | "shifting" | "electrical" | "ac" | "tank" | "pest" | "plumbing";

export type Review = {
  name: string;
  /** reviewer's profile line on Google, as shown */
  meta: string;
  stars: number;
  tag: ReviewTag;
  text: string;
};

export const REVIEWS: Review[] = [
  {
    name: "Deepa A",
    meta: "3 reviews · 4 photos",
    stars: 5,
    tag: "deepClean",
    text: `I contacted Mr. Rajesh from Unique Home Service Cleaning in Tirupathur after finding their service online, and I'm glad I made the right choice.

Before shifting to my new house, I needed a deep cleaning service, especially for the bathrooms, which were in a very bad condition. The team arrived on time, and I was extremely impressed with the quality of their work.
Although I couldn't meet the team in person, I coordinated everything over the phone with Mr. Rajesh. He understood all my requirements, coordinated everything very well, and ensured the cleaning was done perfectly.
Thank you so much, sir, for the excellent service. I am looking forward to using your shifting and electrical installation services as well. Highly recommended!`,
  },
  {
    name: "Rahman Rahman",
    meta: "1 review",
    stars: 5,
    tag: "shifting",
    text: `I recently used Unique Home Service for shifting my items from Chennai to Tirupattur. Initially, I had some doubts, but the customer care team responded very well and shared a clear quotation after checking my item details.

The team arrived on time, packed all items neatly and safely, and handled everything very professionally. The fridge and washing machine were packed properly with corner protection. Delivery, unloading, and installation were done smoothly.

All the technicians were knowledgeable, and Mr. Rajesh from customer care explained everything clearly and supported us throughout. Overall, the service was excellent and worth the cost. I am very satisfied and will definitely recommend this service to others.

Thank you, Unique Home Service!`,
  },
  {
    name: "RAJIV Muthaiyan",
    meta: "Local Guide · 9 reviews · 24 photos",
    stars: 5,
    tag: "cleaning",
    text: `I am beyond impressed with the service I received today! The team arrived exactly on time and was incredibly professional from start to finish. They didn't just do a surface clean; they paid attention to the tiny details I usually miss, like the baseboards and behind the kitchen appliances. My home feels refreshed, smells amazing, and truly sparkles. It is such a relief to come home to a perfectly clean space. I would highly recommend them to anyone looking for a reliable and thorough cleaning service !!! Special Thanks to Rajesh bro and team 🔥💪😍`,
  },
  {
    name: "Vignesh Rider",
    meta: "4 reviews",
    stars: 5,
    tag: "plumbing",
    text: `Hi, my name is Vignesh, and I am from Uthangarai. We chose Unique Home Service for bathroom cleaning and plumbing work. First, the technician visited and provided a quotation, which we reviewed and approved. After that, three technicians came and checked the plumbing issue, as water was not coming properly in all my bathrooms. They inspected everything carefully and completed the work efficiently. The technicians did an excellent job. The bathroom cleaning service was also very good. I would give them a five-star rating and would highly recommend their service to others.`,
  },
  {
    name: "Pavithra Pavithra",
    meta: "1 review",
    stars: 5,
    tag: "cleaning",
    text: `I found Unique Home Service on Google when searching for a cleaning service. At first, I had a small doubt since all the staff were ladies, but they did an amazing job! They visited my place, gave a clear quotation, and cleaned everything perfectly and professionally.

Their work was sincere, neat, and beyond my expectations. Mr. Rajesh, the owner, explained everything politely and respectfully. I’m really happy with their service and will definitely recommend Unique Home Service to everyone.

⭐️⭐️⭐️⭐️⭐️ Excellent experience!`,
  },
  {
    name: "lubna lubna",
    meta: "5 reviews",
    stars: 5,
    tag: "ac",
    text: `I had my AC serviced on April 13th by Unique Home Service Tirupattur. I am very satisfied with the overall experience. The team was prompt in their response and handled the service efficiently. Mr. Vaseem carried out the AC servicing with professionalism and attention to detail. I appreciate the quality of work and would recommend their services to others.

Again on September 25th I had a good experience with Unique Home Service, Tirupattur. Their team was professional, responsive, and helpful. The service was well-organised, and I appreciate their effort and attention to detail. Thank you for providing good service. Highly recommended!`,
  },
  {
    name: "Abishek JS",
    meta: "3 reviews · 5 photos",
    stars: 5,
    tag: "deepClean",
    text: `We recently completed the construction and full interior décor for our new home and hired Unique Home Services for a deep cleaning service before moving in. Overall, the experience was very good.

Their team arrived on time and carried out a thorough post-construction deep cleaning across the entire house. They carefully removed construction dust, paint marks, and debris from floors, windows, cabinets, and all interior surfaces. Special attention was given to the newly installed interior elements such as wardrobes, kitchen cabinets, shelves, and fixtures, ensuring everything was cleaned without causing any damage.

What we appreciated the most was their dedication to ensuring customer satisfaction. The team was extremely polite and professional throughout the process. They carried out multiple rounds of cleaning and revisited the site on several occasions to make sure every unit and area was properly cleaned until I was fully satisfied and gave confirmation.

Despite the repeated visits required, they regularly traveled to the site and ensured the job was completed to a high standard. This level of commitment was truly appreciated.

A special mention to the owner, Mr. Rajesh, who was very polite, passionate, and dedicated to his work. His friendly attitude and the sincerity with which he approaches his profession clearly show that he truly respects and values the work he does. With such dedication and professionalism, I strongly believe he will attain great heights in his field.

Wishing Mr. Rajesh and his entire team at Unique Home Services continued success and all the very best for the future.`,
  },
  {
    name: "Sharmila Saravanan",
    meta: "4 reviews",
    stars: 5,
    tag: "pest",
    text: `The sevice was very Excellent... I used the termite control service. The service was very clean and neat. They done the service with reasonable cost also. Most important thing is they responds quickly and confirms the service within a day. I really thankful to the team for the service they completed.`,
  },
  {
    name: "Jeevitha Jeevi",
    meta: "1 review",
    stars: 5,
    tag: "tank",
    text: `Thank you to the Unique Home Service team 🙏
You did an excellent job cleaning our tank. The work was very neat and professional.
The result is really impressive 👍
I truly appreciate your service and would definitely recommend you. Thank you!`,
  },
  {
    name: "Nagarathinam Nagarathinam",
    meta: "1 review",
    stars: 5,
    tag: "shifting",
    text: `Excellent House Shifting Service by Unique Home Service!
I recently used Unique Home Service for my house shifting. Their service was highly professional, punctual, and careful with all the items.
They packed everything securely and ensured safe delivery on time.
The team was polite, friendly, and very efficient.
I didn’t have to worry about anything — they managed it all smoothly.
Thank you, Unique Home Service! I’m truly satisfied and will definitely recommend your service to others.`,
  },
  {
    name: "Mahalakshmi R",
    meta: "1 review",
    stars: 5,
    tag: "deepClean",
    text: `We planned for deep cleaning for our New Home . And cald Rajesh unique home service owner .. They did an excellent job ,they cleaning was perfect neat and very clean. I inspired on their work especially Shanta ,pavithra and Sandhya .these girls are too friendly and good presence .my big thanks to Rajesh sir and team ..Shanta pavithra and Sandhya Happy women's day. great going all the best for ur future projects...`,
  },
  {
    name: "Aruna Prabhakaran",
    meta: "2 reviews · 5 photos",
    stars: 5,
    tag: "bathroom",
    text: `In unique home service, I booked a bathroom cleaning service to remove salt stains. They did an excellent job, and the bathroom looks much cleaner now. The staff was professional and completed the work neatly.Highly recommended and worth the money!`,
  },
  {
    name: "sandhiya",
    meta: "1 review",
    stars: 5,
    tag: "electrical",
    text: `I availed three services from Unique Home Service: Electrical, Bathroom Cleaning, and Kitchen Cleaning. The workers arrived on time, completed all the tasks efficiently, and handed everything over neatly. I was very impressed with their service. I highly recommend this service to others as well. Thank you, Unique Home Service – your service is excellent.`,
  },
  {
    name: "Nandhakumar Nandhu",
    meta: "Local Guide · 3 reviews",
    stars: 5,
    tag: "electrical",
    text: `I contacted them online regarding the ceiling fan hook installation and water heater service. The service was excellent. Mr. Rajesh Kumar was very friendly, polite, and professional in his communication. I am very satisfied with the service. Highly recommended!`,
  },
  {
    name: "S. Siddesh Sekar",
    meta: "5 reviews",
    stars: 5,
    tag: "shifting",
    text: `Excellent Service given by Mr.Rajesh & his team. They came on time & have done the entire shifting to my new home very safely. I appreciate their work including cleaning of the house. Price for the shifting also very reasonable.`,
  },
];
