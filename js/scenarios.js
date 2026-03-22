/**
 * scenarios.js — SAR Adversarial Scenarios for Track 1
 * PHANTOM (attacker/MAX) = vessel evasion strategies
 * AEGIS   (defender/MIN) = YOLOv5n-SAR countermeasures
 */
const SCENARIOS = {
  rcs: {
    id:'rcs', short:'RCS-MANEUVER',
    title:'Low-RCS Maneuver', subtitle:'Radar Cross-Section Minimisation',
    track1link:'Evasion → reduced backscatter → tests YOLOv5n precision under low-SNR',
    desc:'Vessel reduces RCS by heading bow-on to the satellite, cutting broadside area ~80%. Backscatter drops 10–15 dB near CFAR noise floor. AEGIS counters with polarimetric decomposition and multi-look coherent averaging.',
    atkMoves:['Bow-on heading','Hull angle −45°','Speed reduction','Wake suppression','Broadside avoid'],
    defMoves:['Multi-look avg','VV+VH fusion','CFAR threshold↓','Lee filter adapt','Aspect prior'],
    evalGrid:[[8,-1,3,-2,5],[-3,7,-1,4,-2],[2,-4,6,1,-3],[0,3,-2,7,1],[-3,5,2,-1,6]],
    atkDetails:['Orient bow toward SAR orbit — RCS −12 dB','Diagonal aspect — 8 dB reduction','Slow to 1 kt — collapse wake','Tight turn to erase Kelvin wake','Maintain non-broadside throughout pass'],
    defDetails:['4-look coherent avg, speckle σ −50%','Dual-pol ratio highlights metal','Lower FAR 5e-5→1e-5','Adaptive 7×7 Lee, preserves edges','Bayesian prior on ship aspect ratio'],
  },
  clutter: {
    id:'clutter', short:'COASTAL-CLUTTER',
    title:'Near-Shore Clutter', subtitle:'Coastal Backscatter Camouflage',
    track1link:'High-backscatter boundary → tests CFAR adaptivity and land masking robustness',
    desc:'Vessel anchors within 500m of breakwater. Land/sea boundary creates high-backscatter clutter — OS-CFAR raises threshold and misses the ship. AEGIS applies DEM-derived land masking and 2D OS-CFAR.',
    atkMoves:['Port anchorage','Bridge shadow','Breakwater hide','Jetty mask','Inlet camouflage'],
    defMoves:['GRD land mask','2D OS-CFAR','Coastline prior','GLCM texture','GRD composite'],
    evalGrid:[[9,2,-3,4,0],[-4,8,1,-2,5],[3,-2,7,0,-3],[1,4,-1,6,2],[-3,6,3,-2,8]],
    atkDetails:['Inside harbor — CFAR masks full area','Azimuth shadow beneath bridge masks return','Double-bounce clutter behind breakwater','Range shadow overlap along jetty face','Shallow inlet — volume scatter bloom'],
    defDetails:['5m DEM-derived land mask + 200m buffer','2D ordered-statistic CFAR, 32×32 cells','OSM coastline exclusion zones','GLCM energy distinguishes man-made','Multi-temporal median removes static clutter'],
  },
  aspect: {
    id:'aspect', short:'ASPECT-SPOOF',
    title:'Aspect Angle Spoof', subtitle:'SAR Geometric Exploitation',
    track1link:'ISAR blur + end-on geometry → tests multi-pass fusion and Doppler compensation',
    desc:'Ship exploits SAR side-looking geometry. End-on aspect cuts RCS by 75%. Combined with ISAR blur from target motion the vessel becomes an unresolved point target. AEGIS uses multi-temporal fusion and ISAR refocusing.',
    atkMoves:['End-on orient','Diagonal sprint','Zigzag path','Doppler null','RCS null align'],
    defMoves:['Multi-pass fuse','Orbit diversity','ISAR refocus','Doppler centroid','Shape prior'],
    evalGrid:[[8,-2,3,9,1],[-4,7,-1,5,-3],[2,4,-3,6,0],[7,-2,4,-1,3],[1,5,-2,3,-4]],
    atkDetails:['Bow/stern toward sensor — minimum RCS lobe','High-speed diagonal — Doppler smear 3px','Irregular course, aspect shifts every 2 min','Speed producing zero Doppler at orbit angle','Align to known antenna pattern null'],
    defDetails:['Ascending+descending pass fusion ±1 day','Adjacent 12-day revisit tracks cross-corr','Inverse SAR motion comp 256-pt autofocus','True Doppler centroid → velocity vector','Length/width prior from AIS vessel type'],
  },
  cluster: {
    id:'cluster', short:'NMS-CONFUSION',
    title:'Vessel Clustering', subtitle:'NMS Suppression Attack',
    track1link:'IoU overlap forces NMS suppression → directly stresses Track 1 NMS requirement',
    desc:'Convoy of 4–6 vessels in tight formation causes IoU > 0.5, triggering NMS suppression of all but one detection — count understated by 60–80%. AEGIS tunes IoU threshold and applies instance segmentation on the merged patch.',
    atkMoves:['Tight convoy','Overlap bboxes','Size mimicry','Wake interleave','Bow occlusion'],
    defMoves:['IoU NMS 0.25','Instance seg','Density split','Patch overlap↑','Centroid track'],
    evalGrid:[[-1,8,5,-3,7],[3,-4,8,1,-2],[6,2,-1,7,0],[-2,5,3,-3,6],[4,-1,7,2,-3]],
    atkDetails:['Inter-vessel gap < 1 hull length, IoU 0.65','Force 50%+ bbox overlap across all vessels','Uniform vessel class → single merged box','Interleaved wakes create false joint signature','Lead ship occludes mid-convoy from orbit'],
    defDetails:['Lower NMS IoU 0.45→0.25 recovers overlaps','YOLOv5-seg pixel masks separate hulls','Watershed on detection density map','Increase stride overlap 50px→120px','Track centroid displacement between looks'],
  },
  weather: {
    id:'weather', short:'RAIN-COVER',
    title:'Weather Cover Exploit', subtitle:'Rain Cell Penetration Attack',
    track1link:'Rain attenuates C-band SAR → tests NESZ robustness and polarimetric correction in YOLOv5n',
    desc:'Rainfall >10 mm/hr produces volume scattering attenuating C-band 1–3 dB/km. Vessel hides in convective cell where NESZ degrades 8 dB. AEGIS applies ERA5 rain rate correction and H/V polarimetric decomposition.',
    atkMoves:['Rain cell entry','Storm front','High sea state','Swell confusion','Foam scatter'],
    defMoves:['H/V pol ratio','Rain rate corr','Wind correction','Maritime CFAR','L-band fuse'],
    evalGrid:[[8,1,-3,4,2],[5,-2,7,-1,3],[-4,6,2,-3,7],[1,4,-1,5,-2],[3,-5,8,0,4]],
    atkDetails:['Position inside >15mm/hr convective cell','Use frontal system, 200km×50km coverage','Beaufort 7+ — sea clutter σ0 rises 6 dB','Long-period swell aligned with heading','Whitecap foam uniformly raises NRCS'],
    defDetails:['HH/VV ratio removes rain contribution','ERA5 rain rate map per-pixel correction','ECMWF 10m wind → CMOD5 σ0 correction','Dynamic sea-state window adaptation','ALOS-2 L-band fusion — rain transparent'],
  },
};