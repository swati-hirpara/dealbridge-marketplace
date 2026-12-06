import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import User from './models/User.js';
import Business from './models/Business.js';
import Category from './models/Category.js';
import Product from './models/Product.js';
import Quotation from './models/Quotation.js';
import Negotiation from './models/Negotiation.js';
import Order from './models/Order.js';
import Review from './models/Review.js';
import Notification from './models/Notification.js';

dotenv.config();

export const seedDatabase = async (exitOnDone = true) => {
  if (mongoose.connection.readyState === 0) {
    await connectDB();
  }

  await Promise.all([
    User.deleteMany({}),
    Business.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Quotation.deleteMany({}),
    Negotiation.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  await Category.insertMany([
    { name: 'Industrial Metals', slug: 'industrial-metals', description: 'TMT steel rods, HR/CR coils, aluminium sheets, brass & copper.', icon: 'Anvil' },
    { name: 'Electrical & Wiring', slug: 'electrical-wiring', description: 'Copper wire, armoured cables, motors, transformers & solar.', icon: 'Zap' },
    { name: 'Polymers & Plastics', slug: 'polymers-plastics', description: 'HDPE, PP, PVC resin pellets, polycarbonate & stretch films.', icon: 'Hexagon' },
    { name: 'Hardware & Fasteners', slug: 'hardware-fasteners', description: 'High-tensile bolts, bearings, brass valves, flanges & fittings.', icon: 'Wrench' },
    { name: 'Packaging & Paper', slug: 'packaging-paper', description: 'Corrugated cartons, kraft rolls, pallets, FIBC jumbo bags & tapes.', icon: 'Package' },
    { name: 'Construction Materials', slug: 'construction-materials', description: 'OPC cement, I-beams, AAC blocks, tiles, glass & aggregates.', icon: 'Building2' },
    { name: 'Chemicals & Lubricants', slug: 'chemicals-lubricants', description: 'Hydraulic oils, caustic soda flakes, epoxy coatings & pigments.', icon: 'FlaskConical' },
    { name: 'Machinery & Safety', slug: 'machinery-safety', description: 'TIG/MIG welders, industrial compressors & PPE safety gear.', icon: 'HardHat' },
  ]);

  const salt = await bcrypt.genSalt(10);
  const hash = (pw) => bcrypt.hash(pw, salt);

  await User.create({
    name: 'Siddharth Mehta',
    email: 'admin@dealbridge.in',
    password: await hash('Admin@123'),
    mobile: '+91 98250 10001',
    role: 'admin',
  });

  const buyer1 = await User.create({
    name: 'Arjun Deshmukh',
    email: 'arjun@craftwood.in',
    password: await hash('Buyer@123'),
    mobile: '+91 98250 20011',
    role: 'buyer',
  });
  const buyer1Biz = await Business.create({
    userId: buyer1._id,
    businessName: 'CraftWood Furniture Works',
    ownerName: 'Arjun Deshmukh',
    businessType: 'Manufacturer',
    address: 'Plot 42, Naroda GIDC Phase II',
    city: 'Ahmedabad',
    state: 'Gujarat',
    gstNumber: '24AABCC4821D1Z5',
    description: 'Commercial modular furniture and steel-frame architectural fixtures manufacturer procuring bulk steel, aluminium, and fasteners.',
    productFocus: ['Steel Rods', 'Aluminium Sheets', 'Industrial Fasteners'],
    establishedYear: 2015,
    verified: true,
    verificationStatus: 'verified',
  });
  buyer1.businessId = buyer1Biz._id;
  await buyer1.save();

  const buyer2 = await User.create({
    name: 'Meera Nair',
    email: 'meera@horizoninfra.in',
    password: await hash('Buyer@123'),
    mobile: '+91 98250 20022',
    role: 'buyer',
  });
  const buyer2Biz = await Business.create({
    userId: buyer2._id,
    businessName: 'Horizon Infra Projects Pvt Ltd',
    ownerName: 'Meera Nair',
    businessType: 'Industrial Buyer',
    address: '18, Ring Road Industrial Estate',
    city: 'Surat',
    state: 'Gujarat',
    gstNumber: '24AADCH9104E1Z2',
    description: 'EPC infrastructure contractor sourcing bulk structural steel, electrical wiring, cement, and polymer piping across Western India.',
    productFocus: ['Structural Steel', 'Copper Wire', 'OPC Cement'],
    establishedYear: 2012,
    verified: true,
    verificationStatus: 'verified',
  });
  buyer2.businessId = buyer2Biz._id;
  await buyer2.save();

  const seller1 = await User.create({
    name: 'Rajeshbhai Patel',
    email: 'rajesh@patelsteel.in',
    password: await hash('Seller@123'),
    mobile: '+91 98250 30011',
    role: 'seller',
  });
  const seller1Biz = await Business.create({
    userId: seller1._id,
    businessName: 'Patel Steel Industries',
    ownerName: 'Rajeshbhai Patel',
    businessType: 'Manufacturer',
    address: 'Survey 114, Chitra GIDC',
    city: 'Bhavnagar',
    state: 'Gujarat',
    gstNumber: '24AAACP7712M1Z8',
    description: 'Leading supplier of industrial steel materials in Bhavnagar — precision-rolled steel sheets, Fe-550D steel rods, I-beams, and GI pipes.',
    productFocus: ['Steel Sheets', 'Steel Rods', 'I-Beams'],
    establishedYear: 2008,
    verified: true,
    verificationStatus: 'verified',
    ratingAvg: 4.8,
    qualityAvg: 4.9,
    communicationAvg: 4.8,
    deliveryAvg: 4.7,
    ratingCount: 1,
  });
  seller1.businessId = seller1Biz._id;
  await seller1.save();

  const seller2 = await User.create({
    name: 'Vikramjit Gohil',
    email: 'vikram@saurashtrametals.in',
    password: await hash('Seller@123'),
    mobile: '+91 98250 30022',
    role: 'seller',
  });
  const seller2Biz = await Business.create({
    userId: seller2._id,
    businessName: 'Saurashtra Metals & Alloys',
    ownerName: 'Vikramjit Gohil',
    businessType: 'Wholesaler',
    address: 'Plot 88, Sihor Rolling Mill Zone',
    city: 'Bhavnagar',
    state: 'Gujarat',
    gstNumber: '24AABCS8834K1Z1',
    description: 'High-volume wholesaler of non-ferrous alloys, marine-grade aluminium sheets, electrolytic copper coils, transformers, and switchgear.',
    productFocus: ['Steel Rods', 'Aluminium Sheets', 'Copper Wire'],
    establishedYear: 2011,
    verified: true,
    verificationStatus: 'verified',
    ratingAvg: 4.5,
    qualityAvg: 4.5,
    communicationAvg: 5.0,
    deliveryAvg: 4.0,
    ratingCount: 1,
  });
  seller2.businessId = seller2Biz._id;
  await seller2.save();

  const seller3 = await User.create({
    name: 'Kavita Shah',
    email: 'kavita@apexpolymers.in',
    password: await hash('Seller@123'),
    mobile: '+91 98250 30033',
    role: 'seller',
  });
  const seller3Biz = await Business.create({
    userId: seller3._id,
    businessName: 'Apex Industrial Polymers',
    ownerName: 'Kavita Shah',
    businessType: 'Distributor',
    address: 'GIDC Makarpura, Plot C-19',
    city: 'Vadodara',
    state: 'Gujarat',
    gstNumber: '24AAACA5419N1Z9',
    description: 'Authorized B2B distributor for virgin HDPE granules, PVC resin, industrial chemicals, and export-grade corrugated packaging.',
    productFocus: ['HDPE Granules', 'PVC Resin', 'Corrugated Cartons'],
    establishedYear: 2016,
    verified: true,
    verificationStatus: 'verified',
  });
  seller3.businessId = seller3Biz._id;
  await seller3.save();

  const seller4 = await User.create({
    name: 'Rohit Jadeja',
    email: 'rohit@bharatfasteners.in',
    password: await hash('Seller@123'),
    mobile: '+91 98250 30044',
    role: 'seller',
  });
  const seller4Biz = await Business.create({
    userId: seller4._id,
    businessName: 'Bharat Precision Fasteners',
    ownerName: 'Rohit Jadeja',
    businessType: 'Manufacturer',
    address: 'Metoda GIDC Gate 3, Plot 204',
    city: 'Rajkot',
    state: 'Gujarat',
    gstNumber: '24AABCB6623L1Z4',
    description: 'ISO-certified manufacturer of 8.8 & 10.9 grade high-tensile fasteners, ball bearings, CNC brass fittings, and workshop machinery.',
    productFocus: ['High-Tensile Bolts', 'Ball Bearings', 'Brass Fittings'],
    establishedYear: 2019,
    verified: true,
    verificationStatus: 'verified',
  });
  seller4.businessId = seller4Biz._id;
  await seller4.save();

  const sellerList = [
    { user: seller1, biz: seller1Biz },
    { user: seller2, biz: seller2Biz },
    { user: seller3, biz: seller3Biz },
    { user: seller4, biz: seller4Biz },
  ];

  const catalogSpecs = [
    ['Fe-550D Mild Steel Rods (12mm)', 'Industrial Metals', 75, 'kg', 5000, 250, 4, 'Bhavnagar, Gujarat', 0, 'High-ductility TMT steel rods ideal for furniture frames and structural fabrication.', [{ key: 'Grade', value: 'IS 1786 Fe-550D' }, { key: 'Diameter', value: '12 mm' }]],
    ['Industrial Steel Bars (Prime Billet)', 'Industrial Metals', 80, 'kg', 8500, 200, 3, 'Bhavnagar, Gujarat', 1, 'Prime mill-certified mild steel bars with uniform tensile strength.', [{ key: 'Grade', value: 'ASTM A36' }, { key: 'Dispatch', value: 'Flatbed Truck' }]],
    ['6061-T6 Aluminium Sheet (2mm)', 'Industrial Metals', 210, 'kg', 2400, 100, 5, 'Bhavnagar, Gujarat', 1, 'Corrosion-resistant architectural 6061-T6 aluminium sheets with protective PVC film.', [{ key: 'Alloy', value: 'AA 6061-T6' }, { key: 'Size', value: '1220 x 2440 mm' }]],
    ['CRCA Cold Rolled Steel Coils', 'Industrial Metals', 84, 'kg', 6200, 300, 5, 'Bhavnagar, Gujarat', 0, 'Deep-drawing CRCA cold rolled steel coils for precision cabinetry and enclosures.', [{ key: 'Grade', value: 'IS 513 CR2' }, { key: 'Thickness', value: '1.2 mm' }]],
    ['SS 304 Brushed Stainless Plates', 'Industrial Metals', 265, 'kg', 3200, 100, 5, 'Bhavnagar, Gujarat', 0, 'Food & pharmaceutical grade AISI 304 brushed finish stainless plates.', [{ key: 'Alloy', value: 'AISI 304' }, { key: 'Finish', value: 'No. 4 Satin' }]],
    ['Galvanized Iron (GI) Schedule 40 Pipes', 'Industrial Metals', 92, 'kg', 7000, 250, 4, 'Bhavnagar, Gujarat', 0, 'Hot-dip zinc-coated GI pipes for industrial plumbing and scaffolding.', [{ key: 'Zinc Coat', value: '120 GSM' }, { key: 'Length', value: '6 meters' }]],
    ['Free-Cutting Brass Rods (C36000)', 'Industrial Metals', 615, 'kg', 1100, 50, 4, 'Rajkot, Gujarat', 3, 'Precision extruded free-machining brass rods for CNC turned components.', [{ key: 'Alloy', value: 'CuZn39Pb3' }, { key: 'Diameter', value: '25 mm' }]],
    ['Refined Electrolytic Copper Ingots', 'Industrial Metals', 810, 'kg', 1500, 100, 5, 'Bhavnagar, Gujarat', 1, '99.95% pure cathode-grade copper ingots for foundry melting.', [{ key: 'Purity', value: '99.95% Cu' }, { key: 'Ingot Wt', value: '25 kg' }]],

    ['Electrolytic Copper Winding Wire', 'Electrical & Wiring', 850, 'kg', 900, 50, 4, 'Bhavnagar, Gujarat', 1, 'Oxygen-free bright annealed copper wire spools for transformers and motor coils.', [{ key: 'Purity', value: '99.97% ETP' }, { key: 'Gauge', value: '14 AWG' }]],
    ['XLPE 4-Core Armoured Power Cable', 'Electrical & Wiring', 420, 'meter', 3500, 100, 5, 'Bhavnagar, Gujarat', 1, '1100V heavy-duty underground steel-strip armoured power distribution cable.', [{ key: 'Core', value: '4 x 25 sq.mm' }, { key: 'Insulation', value: 'FR-LSH XLPE' }]],
    ['10 HP 3-Phase IE3 Induction Motor', 'Electrical & Wiring', 24500, 'piece', 65, 2, 6, 'Rajkot, Gujarat', 3, 'High-efficiency cast-iron body squirrel cage induction motor for factory lines.', [{ key: 'Power', value: '7.5 kW / 10 HP' }, { key: 'RPM', value: '1440 RPM' }]],
    ['250 kVA Oil-Cooled Distribution Transformer', 'Electrical & Wiring', 285000, 'piece', 12, 1, 14, 'Bhavnagar, Gujarat', 1, 'BIS-certified step-down 11kV/433V copper-wound industrial transformer.', [{ key: 'Rating', value: '250 kVA' }, { key: 'Cooling', value: 'ONAN' }]],
    ['550W Mono-PERC Bifacial Solar Panels', 'Electrical & Wiring', 11200, 'piece', 450, 10, 5, 'Vadodara, Gujarat', 2, 'High-yield commercial rooftop solar PV modules with 25-year performance rating.', [{ key: 'Output', value: '550 Wp' }, { key: 'Efficiency', value: '21.6%' }]],
    ['MCCB 400A Industrial Switchgear Panel', 'Electrical & Wiring', 18500, 'piece', 85, 2, 4, 'Bhavnagar, Gujarat', 1, 'IP54 powder-coated distribution switchgear panel with thermal-magnetic trip.', [{ key: 'Rated Current', value: '400A 4P' }, { key: 'Breaking', value: '36 kA' }]],
    ['150W LED High-Bay Warehouse Luminaires', 'Electrical & Wiring', 2650, 'piece', 600, 20, 3, 'Vadodara, Gujarat', 2, 'Die-cast aluminium surge-protected warehouse lighting fixtures (IP66).', [{ key: 'Lumens', value: '21,000 lm' }, { key: 'CCT', value: '5700K Cool White' }]],

    ['Virgin HDPE Blow Molding Granules', 'Polymers & Plastics', 118, 'kg', 12000, 500, 3, 'Vadodara, Gujarat', 2, 'High-density polyethylene resin pellets for chemical drums and containers.', [{ key: 'MFI', value: '0.35 g/10min' }, { key: 'Bag', value: '25 kg Sack' }]],
    ['Polypropylene Homopolymer Pellets (PP)', 'Polymers & Plastics', 112, 'kg', 15000, 500, 3, 'Vadodara, Gujarat', 2, 'High-stiffness injection & extrusion grade PP granules for crates and trays.', [{ key: 'MFI', value: '12 g/10min' }, { key: 'Origin', value: 'Virgin Prime' }]],
    ['Rigid UPVC Industrial Conduit Pipes', 'Polymers & Plastics', 145, 'meter', 8000, 200, 4, 'Vadodara, Gujarat', 2, 'Schedule 80 heavy-wall grey UPVC industrial fluid and cable conduit pipes.', [{ key: 'Diameter', value: '50 mm' }, { key: 'Pressure', value: '10 kg/cm²' }]],
    ['UV-Protected Polycarbonate Solid Sheets', 'Polymers & Plastics', 640, 'piece', 950, 25, 5, 'Vadodara, Gujarat', 2, 'Impact-resistant clear polycarbonate machine guards and skylight glazing sheets.', [{ key: 'Thickness', value: '4 mm' }, { key: 'Size', value: '4 x 8 ft' }]],
    ['LLDPE Machine-Grade Stretch Wrap Film', 'Polymers & Plastics', 142, 'kg', 4200, 100, 2, 'Vadodara, Gujarat', 2, '23-micron high-puncture pallet wrapping film rolls with 300% pre-stretch.', [{ key: 'Thickness', value: '23 Micron' }, { key: 'Roll Wt', value: '5 kg' }]],
    ['ABS High-Impact Injection Resin', 'Polymers & Plastics', 168, 'kg', 6500, 250, 4, 'Vadodara, Gujarat', 2, 'Glossy industrial ABS molding granules for appliance housings and auto trim.', [{ key: 'Izod Impact', value: '220 J/m' }, { key: 'Grade', value: 'HI-121' }]],
    ['Cast Nylon-66 Engineering Rod Stock', 'Polymers & Plastics', 395, 'kg', 1400, 30, 5, 'Rajkot, Gujarat', 3, 'Self-lubricating wear-resistant PA66 rods for CNC machined gears and bushes.', [{ key: 'Diameter', value: '60 mm' }, { key: 'Color', value: 'Natural Ivory' }]],

    ['Grade 8.8 High-Tensile Hex Bolt Kit', 'Hardware & Fasteners', 14, 'piece', 25000, 1000, 4, 'Rajkot, Gujarat', 3, 'Zinc-dichromate coated DIN 933 M12 hex bolts with nylock nuts and washers.', [{ key: 'Standard', value: 'DIN 933' }, { key: 'Class', value: '8.8 Alloy' }]],
    ['CNC Machined Brass Compression Fittings', 'Hardware & Fasteners', 125, 'piece', 4000, 200, 4, 'Rajkot, Gujarat', 3, 'Precision-turned CuZn39Pb3 brass couplings for pneumatic and hydraulic lines.', [{ key: 'Pressure', value: '40 Bar' }, { key: 'Thread', value: '1/2" BSP' }]],
    ['SKF-Spec Deep Groove Ball Bearings (6205)', 'Hardware & Fasteners', 240, 'piece', 5000, 100, 3, 'Rajkot, Gujarat', 3, 'Double-sealed 2RS1 chrome steel industrial bearings pre-lubricated for life.', [{ key: 'Bore', value: '25 mm' }, { key: 'Seal', value: '2RS Nitrile' }]],
    ['SS316 Heavy-Duty Wedge Anchor Studs', 'Hardware & Fasteners', 58, 'piece', 12000, 500, 4, 'Rajkot, Gujarat', 3, 'Marine-grade stainless expansion anchor bolts for concrete machinery mounting.', [{ key: 'Size', value: 'M16 x 150 mm' }, { key: 'Grade', value: 'A4 / SS316' }]],
    ['SAE 100R2AT Hydraulic Hose Assemblies', 'Hardware & Fasteners', 680, 'meter', 2200, 50, 5, 'Rajkot, Gujarat', 3, 'Double steel-wire braided high-pressure hydraulic hose with JIC crimped ends.', [{ key: 'Working PSI', value: '4000 PSI' }, { key: 'ID', value: '1/2 inch' }]],
    ['Forged Brass Flanged Gate Valve (2 Inch)', 'Hardware & Fasteners', 1850, 'piece', 420, 10, 4, 'Rajkot, Gujarat', 3, 'Heavy-pattern non-rising stem brass gate valve rated PN20 for steam & water.', [{ key: 'Port', value: '50 mm (2")' }, { key: 'Class', value: 'PN20' }]],
    ['ASTM A105 Carbon Steel Weld-Neck Flanges', 'Hardware & Fasteners', 940, 'piece', 1100, 25, 5, 'Bhavnagar, Gujarat', 0, 'Raised-face ANSI B16.5 Class 150 forged steel pipeline weld-neck flanges.', [{ key: 'Size', value: '4 inch NB' }, { key: 'Rating', value: '150# RF' }]],

    ['Heavy-Duty 5-Ply Export Corrugated Boxes', 'Packaging & Paper', 46, 'piece', 15000, 500, 4, 'Vadodara, Gujarat', 2, 'High-ECT 5-ply virgin kraft master cartons rated up to 35 kg export load.', [{ key: 'Burst Factor', value: '24 BF' }, { key: 'Size', value: '450x350x300mm' }]],
    ['180 GSM Virgin Kraft Paper Jumbo Rolls', 'Packaging & Paper', 44, 'kg', 18000, 1000, 4, 'Vadodara, Gujarat', 2, 'Uncoated high-RCT kraft linerboard reels for corrugation and wrapping.', [{ key: 'GSM', value: '180 GSM' }, { key: 'Deckle', value: '1200 mm' }]],
    ['ISPM-15 Heat-Treated Euro Timber Pallets', 'Packaging & Paper', 980, 'piece', 1800, 50, 5, 'Vadodara, Gujarat', 2, '4-way entry kiln-dried pinewood export pallets stamped ISPM-15 compliant.', [{ key: 'Dimensions', value: '1200 x 800 mm' }, { key: 'Dynamic Load', value: '1500 kg' }]],
    ['BOPP Heavy-Duty Carton Sealing Tape (72mm)', 'Packaging & Paper', 54, 'piece', 10000, 200, 2, 'Vadodara, Gujarat', 2, '48-micron acrylic adhesive transparent packaging tape (65-meter rolls).', [{ key: 'Width', value: '72 mm' }, { key: 'Length', value: '65 m' }]],
    ['1-Ton UV-Stabilized FIBC Jumbo Bulk Bags', 'Packaging & Paper', 310, 'piece', 4500, 100, 4, 'Vadodara, Gujarat', 2, '5:1 safety factor woven polypropylene big bags with duffle top & spout bottom.', [{ key: 'SWL', value: '1000 kg' }, { key: 'Fabric', value: '160 GSM Coated' }]],
    ['Double-Layer Air Bubble Cushioning Rolls', 'Packaging & Paper', 620, 'piece', 1200, 25, 3, 'Vadodara, Gujarat', 2, '100-meter anti-static industrial bubble wrap rolls for fragile export cargo.', [{ key: 'Width', value: '1000 mm' }, { key: 'Bubble', value: '10 mm' }]],
    ['Blued High-Tensile Steel Strapping Coils', 'Packaging & Paper', 115, 'kg', 3600, 100, 4, 'Bhavnagar, Gujarat', 0, '19mm x 0.6mm waxed oscillated-wound steel strapping coils for heavy pallets.', [{ key: 'Break Load', value: '950 kgf' }, { key: 'Width', value: '19 mm' }]],

    ['OPC 53 Grade Bulk Industrial Cement', 'Construction Materials', 365, 'piece', 9000, 100, 2, 'Bhavnagar, Gujarat', 0, 'High early-strength 50 kg bags OPC 53 cement for RCC columns and industrial slabs.', [{ key: 'Standard', value: 'IS 269:2015' }, { key: 'Pack', value: '50 kg Bag' }]],
    ['ISMB 250 Structural Mild Steel I-Beams', 'Construction Materials', 78, 'kg', 14000, 500, 5, 'Bhavnagar, Gujarat', 0, 'Hot-rolled IS 2062 E250 structural steel girders for factory sheds & mezzanines.', [{ key: 'Section', value: 'ISMB 250' }, { key: 'Length', value: '12 meters' }]],
    ['AAC Lightweight Thermal Concrete Blocks', 'Construction Materials', 68, 'piece', 22000, 500, 3, 'Bhavnagar, Gujarat', 0, 'Precision-cut autoclaved aerated concrete masonry blocks (600x200x150 mm).', [{ key: 'Density', value: '600 kg/m³' }, { key: 'Compressive', value: '4.0 N/mm²' }]],
    ['Double-Charged Industrial Porcelain Tiles', 'Construction Materials', 480, 'box', 4500, 100, 5, 'Rajkot, Gujarat', 3, '600x600mm Morbi-grade vitrified heavy-traffic floor tiles (4 pcs/box).', [{ key: 'Size', value: '600 x 600 mm' }, { key: 'Thickness', value: '10 mm' }]],
    ['Elastomeric Acrylic Roof Waterproofing Coat', 'Construction Materials', 245, 'litre', 3000, 100, 4, 'Vadodara, Gujarat', 2, 'Fiber-reinforced UV-reflective seamless terrace & industrial shed waterproofing.', [{ key: 'Elongation', value: '300%' }, { key: 'Pack', value: '20L Bucket' }]],
    ['10mm Toughened Clear Architectural Glass', 'Construction Materials', 1280, 'piece', 1100, 25, 6, 'Vadodara, Gujarat', 2, 'Heat-soaked tempered safety float glass panels with polished edges.', [{ key: 'Thickness', value: '10 mm' }, { key: 'Standard', value: 'EN 12150' }]],
    ['20mm Graded Crushed Basalt Aggregate', 'Construction Materials', 850, 'ton', 1200, 15, 2, 'Bhavnagar, Gujarat', 0, 'Washed cubical black trap stone aggregate for ready-mix concrete plants.', [{ key: 'Size', value: '20 mm Nominal' }, { key: 'Moisture', value: '< 1.5%' }]],

    ['ISO VG 46 Anti-Wear Hydraulic Oil', 'Chemicals & Lubricants', 185, 'litre', 8400, 210, 3, 'Vadodara, Gujarat', 2, '210-litre steel drum mineral hydraulic fluid with high thermal & oxidation stability.', [{ key: 'Viscosity', value: 'ISO VG 46' }, { key: 'Drum', value: '210 Litres' }]],
    ['Caustic Soda Flakes 99% Pure (NaOH)', 'Chemicals & Lubricants', 56, 'kg', 16000, 500, 3, 'Vadodara, Gujarat', 2, 'Rayon-grade sodium hydroxide flakes for effluent treatment, textiles & soap.', [{ key: 'Purity', value: '99.0% Min' }, { key: 'Pack', value: '50 kg HDPE Bag' }]],
    ['Self-Leveling 2-Part Epoxy Floor Coating', 'Chemicals & Lubricants', 340, 'kg', 2600, 100, 4, 'Vadodara, Gujarat', 2, 'Solvent-free chemical-resistant industrial factory floor epoxy kit (Base + Hardener).', [{ key: 'DFT', value: '2 mm System' }, { key: 'Finish', value: 'High Gloss Grey' }]],
    ['Rutile Titanium Dioxide Pigment (TiO2)', 'Chemicals & Lubricants', 275, 'kg', 4000, 200, 4, 'Vadodara, Gujarat', 2, 'High-opacity chloride-process rutile TiO2 powder for paints, plastics & coatings.', [{ key: 'TiO2 Content', value: '95% Min' }, { key: 'Oil Abs.', value: '18 g/100g' }]],

    ['IGBT 400A Industrial TIG/MIG Inverter Welder', 'Machinery & Safety', 34500, 'piece', 45, 1, 5, 'Rajkot, Gujarat', 3, 'Heavy-duty 3-phase IGBT inverter welding rectifier with 60% duty cycle.', [{ key: 'Current', value: '40–400 A' }, { key: 'Input', value: '415V 3-Phase' }]],
    ['10 HP 500L Industrial Reciprocating Air Compressor', 'Machinery & Safety', 68000, 'piece', 24, 1, 7, 'Rajkot, Gujarat', 3, 'Two-stage cast-iron twin-cylinder 500-litre ASME receiver air compressor.', [{ key: 'FAD', value: '36 CFM' }, { key: 'Pressure', value: '12 Bar Max' }]],
    ['IS 2925 Industrial PPE Helmet & Cut-5 Gloves Kit', 'Machinery & Safety', 420, 'piece', 5000, 50, 2, 'Rajkot, Gujarat', 3, 'HDPE ratchet safety helmet paired with nitrile-coated Cut-5 industrial gloves.', [{ key: 'Certification', value: 'IS 2925 / EN 388' }, { key: 'Color', value: 'Safety Yellow' }]],
  ];

  const productDocs = catalogSpecs.map((item, idx) => {
    const [name, category, expectedPrice, unit, availableQuantity, minOrderQuantity, deliveryDays, location, sellerIdx, description, specifications] = item;
    const s = sellerList[sellerIdx];
    const num = String(idx + 1).padStart(2, '0');
    return {
      sellerId: s.user._id,
      businessId: s.biz._id,
      name,
      category,
      description,
      images: [`/products/p${num}.jpg`],
      availableQuantity,
      minOrderQuantity,
      expectedPrice,
      unit,
      deliveryDays,
      location,
      specifications,
      approvalStatus: idx === 49 ? 'pending' : 'approved',
      views: 60 + ((idx * 17) % 190),
    };
  });

  const products = await Product.insertMany(productDocs);
  const [steelPatel, steelSaurashtra, aluSheet, , , , , , copperWire, , , , , , , hdpeGranules] = products;

  const reqDate = new Date(Date.now() + 18 * 86400000);

  const q1 = await Quotation.create({
    rfqCode: 'RFQ-2026-1001',
    batchId: 'BATCH-STEEL-500',
    buyerId: buyer1._id,
    sellerId: seller1._id,
    productId: steelPatel._id,
    requestedQuantity: 500,
    buyerExpectedPrice: 70,
    requiredDate: reqDate,
    deliveryLocation: 'Naroda GIDC, Ahmedabad',
    buyerNotes: 'Need straight 12mm bars with mill test certificate for furniture frame batch.',
    sellerQuotedPrice: 75,
    sellerMinQty: 250,
    estimatedDeliveryDays: 4,
    sellerNotes: 'Ex-works Bhavnagar ready stock; can dispatch within 48 hours of confirmation.',
    status: 'negotiating',
    respondedAt: new Date(Date.now() - 2 * 86400000),
  });

  const q2 = await Quotation.create({
    rfqCode: 'RFQ-2026-1002',
    batchId: 'BATCH-STEEL-500',
    buyerId: buyer1._id,
    sellerId: seller2._id,
    productId: steelSaurashtra._id,
    requestedQuantity: 500,
    buyerExpectedPrice: 70,
    requiredDate: reqDate,
    deliveryLocation: 'Naroda GIDC, Ahmedabad',
    buyerNotes: 'Comparing Bhavnagar suppliers for 500 kg immediate requirement.',
    sellerQuotedPrice: 80,
    sellerMinQty: 200,
    estimatedDeliveryDays: 3,
    sellerNotes: 'Includes express flatbed logistics to Ahmedabad.',
    status: 'quoted',
    respondedAt: new Date(Date.now() - 1 * 86400000),
  });

  const q3 = await Quotation.create({
    rfqCode: 'RFQ-2026-1003',
    buyerId: buyer1._id,
    sellerId: seller2._id,
    productId: aluSheet._id,
    requestedQuantity: 2000,
    buyerExpectedPrice: 205,
    requiredDate: new Date(Date.now() + 25 * 86400000),
    deliveryLocation: 'Naroda GIDC, Ahmedabad',
    buyerNotes: '2 tonnes 6061-T6 sheets with protective film.',
    sellerQuotedPrice: 222,
    sellerMinQty: 500,
    estimatedDeliveryDays: 5,
    sellerNotes: 'Standard mill rate ₹222/kg for 2MT lot.',
    status: 'converted',
    respondedAt: new Date(Date.now() - 10 * 86400000),
  });

  await Quotation.create({
    rfqCode: 'RFQ-2026-1004',
    buyerId: buyer2._id,
    sellerId: seller2._id,
    productId: copperWire._id,
    requestedQuantity: 300,
    buyerExpectedPrice: 815,
    requiredDate: new Date(Date.now() + 14 * 86400000),
    deliveryLocation: 'Ring Road Estate, Surat',
    buyerNotes: 'Require ETP copper coils with spool return option.',
    status: 'requested',
  });

  await Quotation.create({
    rfqCode: 'RFQ-2026-1005',
    buyerId: buyer1._id,
    sellerId: seller3._id,
    productId: hdpeGranules._id,
    requestedQuantity: 1000,
    buyerExpectedPrice: 112,
    requiredDate: new Date(Date.now() + 12 * 86400000),
    deliveryLocation: 'Naroda GIDC, Ahmedabad',
    buyerNotes: 'Regular monthly contract trial batch.',
    sellerQuotedPrice: 116,
    sellerMinQty: 500,
    estimatedDeliveryDays: 3,
    sellerNotes: 'Quoted special introductory factory rate ₹116/kg.',
    status: 'quoted',
    respondedAt: new Date(Date.now() - 6 * 3600000),
  });

  const activeNeg = await Negotiation.create({
    negotiationCode: 'NEG-2026-501',
    quotationId: q1._id,
    buyerId: buyer1._id,
    sellerId: seller1._id,
    productId: steelPatel._id,
    quantity: 500,
    initialPrice: 75,
    currentOfferPrice: 71,
    currentProposer: 'buyer',
    status: 'active',
    history: [
      { round: 1, senderRole: 'seller', senderId: seller1._id, proposedPrice: 75, quantity: 500, message: 'Initial supplier quote for 500 kg Fe-550D Steel Rods at ₹75/kg.', action: 'initial', createdAt: new Date(Date.now() - 36 * 3600000) },
      { round: 2, senderRole: 'buyer', senderId: buyer1._id, proposedPrice: 69, quantity: 500, message: 'We have recurring monthly orders; requesting ₹69/kg for 500 kg lot.', action: 'offer', createdAt: new Date(Date.now() - 28 * 3600000) },
      { round: 3, senderRole: 'seller', senderId: seller1._id, proposedPrice: 73, quantity: 500, message: 'Best margin we can accommodate with mill test cert is ₹73/kg.', action: 'counter', createdAt: new Date(Date.now() - 18 * 3600000) },
      { round: 4, senderRole: 'buyer', senderId: buyer1._id, proposedPrice: 71, quantity: 500, message: 'Let us meet in the middle at ₹71/kg and confirm immediate dispatch.', action: 'counter', createdAt: new Date(Date.now() - 4 * 3600000) },
    ],
  });

  const closedNeg = await Negotiation.create({
    negotiationCode: 'NEG-2026-488',
    quotationId: q3._id,
    buyerId: buyer1._id,
    sellerId: seller2._id,
    productId: aluSheet._id,
    quantity: 2000,
    initialPrice: 222,
    currentOfferPrice: 210,
    currentProposer: 'seller',
    finalPrice: 210,
    status: 'converted',
    history: [
      { round: 1, senderRole: 'seller', senderId: seller2._id, proposedPrice: 222, quantity: 2000, message: 'Initial quote ₹222/kg for 2 tonnes 6061-T6 Aluminium Sheets.', action: 'initial', createdAt: new Date(Date.now() - 10 * 86400000) },
      { round: 2, senderRole: 'buyer', senderId: buyer1._id, proposedPrice: 205, quantity: 2000, message: 'Full 2-tonner payment on dispatch if ₹205/kg.', action: 'offer', createdAt: new Date(Date.now() - 9 * 86400000) },
      { round: 3, senderRole: 'seller', senderId: seller2._id, proposedPrice: 210, quantity: 2000, message: 'Agreed on ₹210/kg final rate for 2000 kg.', action: 'counter', createdAt: new Date(Date.now() - 8 * 86400000) },
      { round: 4, senderRole: 'buyer', senderId: buyer1._id, proposedPrice: 210, quantity: 2000, message: 'Accepted ₹210/kg. Proceeding to bulk order.', action: 'accept', createdAt: new Date(Date.now() - 8 * 86400000) },
    ],
  });

  const deliveredOrder = await Order.create({
    orderNumber: 'DB-ORD-202601',
    buyerId: buyer1._id,
    sellerId: seller2._id,
    productId: aluSheet._id,
    quotationId: q3._id,
    negotiationId: closedNeg._id,
    finalPrice: 210,
    quantity: 2000,
    unit: 'kg',
    totalAmount: 420000,
    deliveryAddress: 'Plot 42, Naroda GIDC Phase II, Ahmedabad, Gujarat',
    expectedDeliveryDate: new Date(Date.now() - 2 * 86400000),
    status: 'Delivered',
    isReviewed: true,
    timeline: [
      { status: 'Pending', note: 'Bulk order confirmed after ₹210/kg negotiation agreement.', updatedAt: new Date(Date.now() - 8 * 86400000) },
      { status: 'Confirmed', note: 'Saurashtra Metals confirmed stock allocation.', updatedAt: new Date(Date.now() - 7 * 86400000) },
      { status: 'Processing', note: 'Sheets inspected & PVC-filmed for dispatch.', updatedAt: new Date(Date.now() - 6 * 86400000) },
      { status: 'Shipped', note: 'Dispatched via GJ-04 transport carrier.', updatedAt: new Date(Date.now() - 4 * 86400000) },
      { status: 'Delivered', note: 'Signed & received at Naroda GIDC warehouse.', updatedAt: new Date(Date.now() - 2 * 86400000) },
    ],
  });

  await Order.create({
    orderNumber: 'DB-ORD-202602',
    buyerId: buyer2._id,
    sellerId: seller1._id,
    productId: steelPatel._id,
    finalPrice: 72,
    quantity: 1200,
    unit: 'kg',
    totalAmount: 86400,
    deliveryAddress: '18, Ring Road Industrial Estate, Surat, Gujarat',
    expectedDeliveryDate: new Date(Date.now() + 3 * 86400000),
    status: 'Shipped',
    isReviewed: false,
    timeline: [
      { status: 'Pending', note: 'Order placed by Horizon Infra Projects.', updatedAt: new Date(Date.now() - 4 * 86400000) },
      { status: 'Confirmed', note: 'Patel Steel Industries confirmed dispatch schedule.', updatedAt: new Date(Date.now() - 3 * 86400000) },
      { status: 'Processing', note: 'Bundling & weighbridge verification completed.', updatedAt: new Date(Date.now() - 2 * 86400000) },
      { status: 'Shipped', note: 'In transit along NH-48 corridor to Surat.', updatedAt: new Date(Date.now() - 1 * 86400000) },
    ],
  });

  await Review.create({
    orderId: deliveredOrder._id,
    buyerId: buyer1._id,
    sellerId: seller2._id,
    productId: aluSheet._id,
    qualityRating: 4.5,
    communicationRating: 5,
    deliveryRating: 4,
    overallRating: 4.5,
    comment: 'Surface finish on the 6061-T6 sheets was spotless and negotiation response was transparent.',
  });

  await Notification.insertMany([
    { userId: seller1._id, type: 'counter_offer', title: `Counteroffer Received (${activeNeg.negotiationCode})`, message: 'CraftWood Furniture Works proposed ₹71/kg for 500 kg Fe-550D Steel Rods.', link: `/negotiations?id=${activeNeg._id}`, isRead: false },
    { userId: buyer1._id, type: 'quote_submitted', title: 'Quotation Received for Industrial Steel Bars', message: 'Saurashtra Metals & Alloys quoted ₹80/kg with 3-day express delivery.', link: '/quotations', isRead: false },
    { userId: buyer1._id, type: 'quote_submitted', title: 'Quotation Received for Virgin HDPE Granules', message: 'Apex Industrial Polymers quoted ₹116/kg (3 days delivery).', link: '/quotations', isRead: false },
    { userId: seller2._id, type: 'rfq_received', title: 'New RFQ for Electrolytic Copper Winding Wire', message: 'Horizon Infra Projects requested 300 kg at target ₹815/kg.', link: '/quotations', isRead: false },
    { userId: buyer2._id, type: 'order_status', title: 'Order DB-ORD-202602: Shipped', message: 'Fe-550D Mild Steel Rods (1200 kg) is in transit to Surat.', link: '/orders', isRead: false },
  ]);

  console.log(`Seeded ${products.length} products with real photos successfully!`);
  if (exitOnDone) process.exit(0);
};

const isDirectRun =
  process.argv[1] && process.argv[1].toLowerCase().endsWith('seed.js');

if (isDirectRun) {
  seedDatabase(true).catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}
