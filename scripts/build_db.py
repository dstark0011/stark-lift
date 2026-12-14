import json, os, re, sys
from PIL import Image
SRC=sys.argv[1] if len(sys.argv)>1 else 'free-exercise-db'  # path to a clone of yuhonas/free-exercise-db
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public')
os.makedirs(OUT+'/ex',exist_ok=True)
d=json.load(open(SRC+'/dist/exercises.json'))
T=lambda s:s.title() if s else s
EQ={'body only':'Bodyweight','barbell':'Barbell','other':'Other','dumbbell':'Dumbbell','cable':'Cable','machine':'Machine','kettlebells':'Kettlebell','bands':'Band','medicine ball':'Medicine Ball','exercise ball':'Exercise Ball','foam roll':'Foam Roller','e-z curl bar':'EZ Bar',None:'Other'}
def typ(x):
    n=x['name'].lower(); c=x['category']; e=x['equipment']
    if c=='cardio': return 'distance_duration'
    if c=='stretching' or 'smr' in n: return 'duration'
    if any(k in n for k in ['plank','wall sit','hold','hang ']) : return 'duration'
    if c=='strongman' and any(k in n for k in ['walk','carry','yoke','sled','prowler','drag']): return 'weight_distance'
    if 'assisted' in n and e in ('machine',): return 'assisted'
    if e in ('body only',None) and c in ('strength','plyometrics','powerlifting'): return 'bodyweight'
    return 'weight_reps'
out=[]; seen=set()
for x in d:
    imgs=[]
    for i,p in enumerate(x['images'][:2]):
        src=SRC+'/exercises/'+p
        dst=f"ex/{x['id']}_{i}.webp"
        if not os.path.exists(OUT+'/'+dst):
            im=Image.open(src).convert('RGB'); im.thumbnail((360,360)); im.save(OUT+'/'+dst,'WEBP',quality=55,method=4)
        imgs.append(dst)
    out.append(dict(id=x['id'],name=x['name'],primary=[T(m) for m in x['primaryMuscles']],secondary=[T(m) for m in x['secondaryMuscles']],
        equipment=EQ.get(x['equipment'],'Other'),category=T(x['category']),level=T(x['level']),mechanic=T(x['mechanic']),
        instructions=x['instructions'],images=imgs,type=typ(x)))
    seen.add(x['name'].lower())
# supplementary modern gym exercises: name|primary|secondary|equipment|type
SUP='''Hip Thrust (Machine)|Glutes|Hamstrings|Machine|weight_reps
Hip Thrust (Smith Machine)|Glutes|Hamstrings|Machine|weight_reps
Glute Bridge|Glutes|Hamstrings|Bodyweight|bodyweight
Single Leg Glute Bridge|Glutes|Hamstrings|Bodyweight|bodyweight
Pendulum Squat (Machine)|Quadriceps|Glutes|Machine|weight_reps
Belt Squat (Machine)|Quadriceps|Glutes|Machine|weight_reps
Hack Squat (Machine)|Quadriceps|Glutes|Machine|weight_reps
V Squat (Machine)|Quadriceps|Glutes|Machine|weight_reps
Leg Press (Horizontal Machine)|Quadriceps|Glutes|Machine|weight_reps
Single Leg Press (Machine)|Quadriceps|Glutes|Machine|weight_reps
Bulgarian Split Squat (Dumbbell)|Quadriceps|Glutes|Dumbbell|weight_reps
Bulgarian Split Squat (Barbell)|Quadriceps|Glutes|Barbell|weight_reps
Bulgarian Split Squat (Bodyweight)|Quadriceps|Glutes|Bodyweight|bodyweight
Walking Lunge (Dumbbell)|Quadriceps|Glutes|Dumbbell|weight_reps
Reverse Lunge (Dumbbell)|Quadriceps|Glutes|Dumbbell|weight_reps
Step Up (Dumbbell)|Quadriceps|Glutes|Dumbbell|weight_reps
Sissy Squat|Quadriceps||Bodyweight|bodyweight
Pistol Squat|Quadriceps|Glutes|Bodyweight|bodyweight
Leg Extension (Machine)|Quadriceps||Machine|weight_reps
Single Leg Extension (Machine)|Quadriceps||Machine|weight_reps
Seated Leg Curl (Machine)|Hamstrings||Machine|weight_reps
Lying Leg Curl (Machine)|Hamstrings||Machine|weight_reps
Standing Leg Curl (Machine)|Hamstrings||Machine|weight_reps
Nordic Hamstring Curl|Hamstrings||Bodyweight|bodyweight
Romanian Deadlift (Dumbbell)|Hamstrings|Glutes,Lower Back|Dumbbell|weight_reps
Single Leg Romanian Deadlift (Dumbbell)|Hamstrings|Glutes|Dumbbell|weight_reps
Good Morning (Barbell)|Hamstrings|Lower Back|Barbell|weight_reps
Back Extension (Machine)|Lower Back|Glutes|Machine|weight_reps
Back Extension (Weighted)|Lower Back|Glutes,Hamstrings|Other|weight_reps
45 Degree Back Extension|Lower Back|Glutes,Hamstrings|Bodyweight|bodyweight
Hip Abduction (Machine)|Abductors|Glutes|Machine|weight_reps
Hip Adduction (Machine)|Adductors||Machine|weight_reps
Glute Kickback (Cable)|Glutes||Cable|weight_reps
Glute Kickback (Machine)|Glutes||Machine|weight_reps
Cable Pull Through|Glutes|Hamstrings|Cable|weight_reps
Standing Calf Raise (Machine)|Calves||Machine|weight_reps
Seated Calf Raise (Machine)|Calves||Machine|weight_reps
Calf Raise (Dumbbell)|Calves||Dumbbell|weight_reps
Single Leg Calf Raise|Calves||Bodyweight|bodyweight
Tibialis Raise|Calves||Bodyweight|bodyweight
Chest Press (Machine)|Chest|Shoulders,Triceps|Machine|weight_reps
Incline Chest Press (Machine)|Chest|Shoulders,Triceps|Machine|weight_reps
Decline Chest Press (Machine)|Chest|Triceps|Machine|weight_reps
Iso-Lateral Chest Press (Machine)|Chest|Shoulders,Triceps|Machine|weight_reps
Pec Deck (Machine)|Chest|Shoulders|Machine|weight_reps
Chest Fly (Machine)|Chest|Shoulders|Machine|weight_reps
Cable Crossover (High to Low)|Chest|Shoulders|Cable|weight_reps
Cable Crossover (Low to High)|Chest|Shoulders|Cable|weight_reps
Incline Dumbbell Fly|Chest|Shoulders|Dumbbell|weight_reps
Incline Bench Press (Dumbbell)|Chest|Shoulders,Triceps|Dumbbell|weight_reps
Svend Press|Chest|Shoulders|Other|weight_reps
Push Up|Chest|Shoulders,Triceps|Bodyweight|bodyweight
Incline Push Up|Chest|Shoulders,Triceps|Bodyweight|bodyweight
Decline Push Up|Chest|Shoulders,Triceps|Bodyweight|bodyweight
Diamond Push Up|Triceps|Chest|Bodyweight|bodyweight
Chest Dip|Chest|Triceps,Shoulders|Bodyweight|bodyweight
Triceps Dip|Triceps|Chest,Shoulders|Bodyweight|bodyweight
Assisted Dip (Machine)|Triceps|Chest|Machine|assisted
Floor Press (Barbell)|Chest|Triceps|Barbell|weight_reps
Landmine Press|Shoulders|Chest,Triceps|Barbell|weight_reps
Shoulder Press (Machine)|Shoulders|Triceps|Machine|weight_reps
Seated Overhead Press (Dumbbell)|Shoulders|Triceps|Dumbbell|weight_reps
Standing Overhead Press (Barbell)|Shoulders|Triceps|Barbell|weight_reps
Push Press (Barbell)|Shoulders|Triceps,Quadriceps|Barbell|weight_reps
Z Press (Barbell)|Shoulders|Triceps,Abdominals|Barbell|weight_reps
Arnold Press (Dumbbell)|Shoulders|Triceps|Dumbbell|weight_reps
Lateral Raise (Dumbbell)|Shoulders||Dumbbell|weight_reps
Lateral Raise (Cable)|Shoulders||Cable|weight_reps
Lateral Raise (Machine)|Shoulders||Machine|weight_reps
Lean-Away Lateral Raise (Dumbbell)|Shoulders||Dumbbell|weight_reps
Front Raise (Dumbbell)|Shoulders||Dumbbell|weight_reps
Front Raise (Cable)|Shoulders||Cable|weight_reps
Rear Delt Fly (Machine)|Shoulders|Middle Back|Machine|weight_reps
Reverse Pec Deck (Machine)|Shoulders|Middle Back|Machine|weight_reps
Rear Delt Fly (Cable)|Shoulders|Middle Back|Cable|weight_reps
Face Pull (Cable)|Shoulders|Traps,Middle Back|Cable|weight_reps
Upright Row (Cable)|Shoulders|Traps|Cable|weight_reps
Handstand Push Up|Shoulders|Triceps|Bodyweight|bodyweight
Pike Push Up|Shoulders|Triceps|Bodyweight|bodyweight
Shrug (Dumbbell)|Traps||Dumbbell|weight_reps
Shrug (Barbell)|Traps||Barbell|weight_reps
Shrug (Machine)|Traps||Machine|weight_reps
Pull Up|Lats|Biceps,Middle Back|Bodyweight|bodyweight
Chin Up|Lats|Biceps|Bodyweight|bodyweight
Neutral Grip Pull Up|Lats|Biceps|Bodyweight|bodyweight
Wide Grip Pull Up|Lats|Biceps,Middle Back|Bodyweight|bodyweight
Weighted Pull Up|Lats|Biceps|Bodyweight|bodyweight
Assisted Pull Up (Machine)|Lats|Biceps|Machine|assisted
Muscle Up|Lats|Triceps,Chest|Bodyweight|bodyweight
Lat Pulldown (Cable)|Lats|Biceps|Cable|weight_reps
Lat Pulldown (Machine)|Lats|Biceps|Machine|weight_reps
Close Grip Lat Pulldown|Lats|Biceps|Cable|weight_reps
Single Arm Lat Pulldown (Cable)|Lats|Biceps|Cable|weight_reps
Straight Arm Pulldown (Cable)|Lats||Cable|weight_reps
Pullover (Machine)|Lats|Chest|Machine|weight_reps
Seated Row (Machine)|Middle Back|Lats,Biceps|Machine|weight_reps
Iso-Lateral Row (Machine)|Middle Back|Lats,Biceps|Machine|weight_reps
Iso-Lateral High Row (Machine)|Lats|Middle Back,Biceps|Machine|weight_reps
Iso-Lateral Low Row (Machine)|Middle Back|Lats|Machine|weight_reps
Chest Supported Row (Dumbbell)|Middle Back|Lats,Biceps|Dumbbell|weight_reps
Chest Supported T-Bar Row|Middle Back|Lats,Biceps|Machine|weight_reps
T-Bar Row|Middle Back|Lats,Biceps|Barbell|weight_reps
Pendlay Row (Barbell)|Middle Back|Lats,Biceps|Barbell|weight_reps
Seal Row (Barbell)|Middle Back|Lats|Barbell|weight_reps
Meadows Row|Lats|Middle Back,Biceps|Barbell|weight_reps
Single Arm Cable Row|Middle Back|Lats,Biceps|Cable|weight_reps
Inverted Row (Bodyweight)|Middle Back|Lats,Biceps|Bodyweight|bodyweight
Rack Pull|Lower Back|Traps,Glutes|Barbell|weight_reps
Deadlift (Trap Bar)|Hamstrings|Glutes,Quadriceps,Lower Back|Other|weight_reps
Bicep Curl (Cable)|Biceps||Cable|weight_reps
Bicep Curl (Machine)|Biceps||Machine|weight_reps
Bayesian Curl (Cable)|Biceps||Cable|weight_reps
Preacher Curl (Machine)|Biceps||Machine|weight_reps
Preacher Curl (Dumbbell)|Biceps||Dumbbell|weight_reps
Spider Curl (Dumbbell)|Biceps||Dumbbell|weight_reps
Reverse Curl (EZ Bar)|Forearms|Biceps|EZ Bar|weight_reps
Triceps Pushdown (Rope)|Triceps||Cable|weight_reps
Triceps Pushdown (Straight Bar)|Triceps||Cable|weight_reps
Triceps Pushdown (V-Bar)|Triceps||Cable|weight_reps
Overhead Triceps Extension (Cable)|Triceps||Cable|weight_reps
Overhead Triceps Extension (Dumbbell)|Triceps||Dumbbell|weight_reps
Skull Crusher (EZ Bar)|Triceps||EZ Bar|weight_reps
Skull Crusher (Dumbbell)|Triceps||Dumbbell|weight_reps
Triceps Extension (Machine)|Triceps||Machine|weight_reps
Triceps Kickback (Cable)|Triceps||Cable|weight_reps
JM Press (Barbell)|Triceps|Chest|Barbell|weight_reps
Wrist Roller|Forearms||Other|weight_reps
Dead Hang|Forearms|Lats|Bodyweight|duration
Farmers Walk|Forearms|Traps,Quadriceps|Dumbbell|weight_distance
Suitcase Carry|Abdominals|Forearms|Dumbbell|weight_distance
Sled Push|Quadriceps|Glutes,Calves|Other|weight_distance
Sled Pull|Hamstrings|Glutes|Other|weight_distance
Hanging Leg Raise|Abdominals|Hip Flexors|Bodyweight|bodyweight
Hanging Knee Raise|Abdominals||Bodyweight|bodyweight
Captain's Chair Leg Raise|Abdominals||Machine|bodyweight
Ab Wheel Rollout|Abdominals|Lats|Other|bodyweight
Cable Crunch|Abdominals||Cable|weight_reps
Crunch (Machine)|Abdominals||Machine|weight_reps
Decline Crunch|Abdominals||Bodyweight|bodyweight
Russian Twist (Weighted)|Abdominals||Other|weight_reps
Pallof Press (Cable)|Abdominals||Cable|weight_reps
Woodchopper (Cable)|Abdominals||Cable|weight_reps
Dead Bug|Abdominals||Bodyweight|bodyweight
Bird Dog|Lower Back|Abdominals|Bodyweight|bodyweight
Side Plank|Abdominals||Bodyweight|duration
Hollow Body Hold|Abdominals||Bodyweight|duration
L-Sit Hold|Abdominals|Triceps|Bodyweight|duration
Copenhagen Plank|Adductors|Abdominals|Bodyweight|duration
Wall Sit|Quadriceps||Bodyweight|duration
V-Up|Abdominals||Bodyweight|bodyweight
Toes to Bar|Abdominals|Lats|Bodyweight|bodyweight
Mountain Climber|Abdominals|Shoulders|Bodyweight|bodyweight
Burpee|Quadriceps|Chest,Shoulders|Bodyweight|bodyweight
Thruster (Barbell)|Quadriceps|Shoulders|Barbell|weight_reps
Thruster (Dumbbell)|Quadriceps|Shoulders|Dumbbell|weight_reps
Wall Ball|Quadriceps|Shoulders|Medicine Ball|weight_reps
Kettlebell Swing (Russian)|Glutes|Hamstrings|Kettlebell|weight_reps
Kettlebell Swing (American)|Glutes|Hamstrings,Shoulders|Kettlebell|weight_reps
Kettlebell Goblet Squat|Quadriceps|Glutes|Kettlebell|weight_reps
Box Jump|Quadriceps|Calves|Bodyweight|bodyweight
Battle Ropes|Shoulders|Abdominals|Other|duration
Jump Rope|Calves|Shoulders|Other|duration
Running|Quadriceps|Hamstrings,Calves|Other|distance_duration
Walking|Quadriceps|Calves|Other|distance_duration
Hiking|Quadriceps|Glutes,Calves|Other|distance_duration
Cycling|Quadriceps|Hamstrings|Other|distance_duration
Spin Bike|Quadriceps|Hamstrings|Machine|distance_duration
Elliptical Trainer|Quadriceps|Hamstrings|Machine|distance_duration
Stair Climber|Quadriceps|Glutes,Calves|Machine|duration
Ski Erg|Lats|Triceps,Abdominals|Machine|distance_duration
Rowing Machine|Middle Back|Quadriceps,Lats|Machine|distance_duration
Swimming|Lats|Shoulders|Other|distance_duration
Assault Bike|Quadriceps|Shoulders|Machine|distance_duration
Incline Treadmill Walk|Glutes|Calves,Hamstrings|Machine|distance_duration
Neck Curl (Plate)|Neck||Other|weight_reps
Neck Extension (Plate)|Neck||Other|weight_reps'''
for line in SUP.strip().split('\n'):
    n,p,s,e,t=line.split('|')
    if n.lower() in seen: continue
    seen.add(n.lower())
    cat='Cardio' if t=='distance_duration' or n in('Stair Climber','Jump Rope','Battle Ropes') else 'Strength'
    out.append(dict(id='x_'+re.sub(r'[^a-z0-9]+','_',n.lower()).strip('_'),name=n,primary=[p],secondary=[x for x in s.split(',') if x],equipment=e,category=cat,level='',mechanic='',instructions=[],images=[],type=t))
out.sort(key=lambda x:x['name'].lower())
json.dump(out,open(OUT+'/exercises.json','w'),separators=(',',':'))
print(len(out))
import collections;print(collections.Counter(x['type'] for x in out))

# ---- post-processing: images for supplementary entries, Hevy-style aliases, popularity ----
IMG={
'Ab Wheel Rollout':'Barbell Ab Rollout','Arnold Press (Dumbbell)':'Arnold Dumbbell Press','Assisted Dip (Machine)':'Dip Machine',
'Assisted Pull Up (Machine)':'Band Assisted Pull-Up','Bicep Curl (Machine)':'Machine Bicep Curl','Bulgarian Split Squat (Dumbbell)':'Split Squat with Dumbbells',
'Cable Crossover (High to Low)':'Cable Crossover','Cable Crossover (Low to High)':'Low Cable Crossover','Cable Pull Through':'Pull Through',
'Calf Raise (Dumbbell)':'Calf Raise On A Dumbbell','Chin Up':'Chin-Up','Close Grip Lat Pulldown':'Close-Grip Front Lat Pulldown',
'Decline Chest Press (Machine)':'Leverage Decline Chest Press','Decline Push Up':'Decline Push-Up','Face Pull (Cable)':'Face Pull',
'Floor Press (Barbell)':'Alternating Floor Press','Front Raise (Cable)':'Front Cable Raise','Front Raise (Dumbbell)':'Front Dumbbell Raise',
'Glute Bridge':'Barbell Glute Bridge','Glute Kickback (Cable)':'Glute Kickback','Good Morning (Barbell)':'Good Morning','Hack Squat (Machine)':'Hack Squat',
'Handstand Push Up':'Handstand Push-Ups','Hanging Knee Raise':'Hanging Leg Raise','Hip Thrust (Smith Machine)':'Barbell Hip Thrust',
'Incline Bench Press (Dumbbell)':'Incline Dumbbell Press','Incline Push Up':'Incline Push-Up','Inverted Row (Bodyweight)':'Inverted Row',
'JM Press (Barbell)':'JM Press','Kettlebell Goblet Squat':'Goblet Squat','Lat Pulldown (Cable)':'Wide-Grip Lat Pulldown','Lat Pulldown (Machine)':'Wide-Grip Lat Pulldown',
'Lateral Raise (Cable)':'Cable Seated Lateral Raise','Lateral Raise (Dumbbell)':'Side Lateral Raise','Leg Extension (Machine)':'Leg Extensions',
'Single Leg Extension (Machine)':'Single-Leg Leg Extension','Leg Press (Horizontal Machine)':'Leg Press','Single Leg Press (Machine)':'Leg Press',
'Lying Leg Curl (Machine)':'Lying Leg Curls','Seated Leg Curl (Machine)':'Seated Leg Curl','Standing Leg Curl (Machine)':'Standing Leg Curl',
'Overhead Triceps Extension (Cable)':'Cable Rope Overhead Triceps Extension','Overhead Triceps Extension (Dumbbell)':'Standing Dumbbell Triceps Extension',
'Pallof Press (Cable)':'Pallof Press','Pistol Squat':'Kettlebell Pistol Squat','Preacher Curl (Dumbbell)':'One Arm Dumbbell Preacher Curl',
'Preacher Curl (Machine)':'Machine Preacher Curls','Push Press (Barbell)':'Push Press','Push Up':'Pushups','Rack Pull':'Rack Pulls',
'Rear Delt Fly (Cable)':'Cable Rear Delt Fly','Reverse Pec Deck (Machine)':'Reverse Machine Flyes','Rear Delt Fly (Machine)':'Reverse Machine Flyes',
'Romanian Deadlift (Dumbbell)':'Stiff-Legged Dumbbell Deadlift','Russian Twist (Weighted)':'Russian Twist','Seated Calf Raise (Machine)':'Seated Calf Raise',
'Seated Overhead Press (Dumbbell)':'Seated Dumbbell Press','Shoulder Press (Machine)':'Machine Shoulder (Military) Press','Shrug (Barbell)':'Barbell Shrug',
'Shrug (Dumbbell)':'Dumbbell Shrug','Single Arm Lat Pulldown (Cable)':'One Arm Lat Pulldown','Sissy Squat':'Weighted Sissy Squat','Spider Curl (Dumbbell)':'Spider Curl',
'Standing Calf Raise (Machine)':'Standing Calf Raises','Standing Overhead Press (Barbell)':'Standing Military Press','Straight Arm Pulldown (Cable)':'Straight-Arm Pulldown',
'T-Bar Row':'T-Bar Row with Handle','Chest Supported T-Bar Row':'Lying T-Bar Row','Triceps Extension (Machine)':'Machine Triceps Extension',
'Triceps Pushdown (Rope)':'Triceps Pushdown - Rope Attachment','Triceps Pushdown (Straight Bar)':'Triceps Pushdown','Triceps Pushdown (V-Bar)':'Triceps Pushdown - V-Bar Attachment',
'Upright Row (Cable)':'Upright Cable Row','Walking Lunge (Dumbbell)':'Dumbbell Lunges','Reverse Lunge (Dumbbell)':'Dumbbell Rear Lunge','Step Up (Dumbbell)':'Dumbbell Step Ups',
'Wide Grip Pull Up':'Wide-Grip Rear Pull-Up','Pull Up':'Pullups','Neutral Grip Pull Up':'Pullups','Weighted Pull Up':'Pullups','Chest Dip':'Dips - Chest Version',
'Triceps Dip':'Dips - Triceps Version','Pec Deck (Machine)':'Butterfly','Chest Fly (Machine)':'Butterfly','Hip Abduction (Machine)':'Thigh Abductor',
'Hip Adduction (Machine)':'Thigh Adductor','Back Extension (Weighted)':'Hyperextensions (Back Extensions)','45 Degree Back Extension':'Hyperextensions (Back Extensions)',
'Back Extension (Machine)':'Hyperextensions (Back Extensions)','Skull Crusher (EZ Bar)':'EZ-Bar Skullcrusher','Incline Dumbbell Fly':'Incline Dumbbell Flyes',
'Decline Crunch':'Decline Crunch','Mountain Climber':'Mountain Climbers','Burpee':'Burpees','Thruster (Dumbbell)':'Kettlebell Thruster','Rowing Machine':'Rowing, Stationary',
'Running':'Running, Treadmill','Spin Bike':'Recumbent Bike','Assault Bike':'Air Bike','Stair Climber':'Stairmaster','Elliptical Trainer':'Elliptical Trainer',
'Deadlift (Trap Bar)':'Trap Bar Deadlift','Pendlay Row (Barbell)':'Bent Over Barbell Row','Seal Row (Barbell)':'Lying Cambered Barbell Row','Reverse Curl (EZ Bar)':'Reverse Barbell Curl',
'Triceps Kickback (Cable)':'Tricep Dumbbell Kickback','Single Arm Cable Row':'Seated One-arm Cable Pulley Rows','Seated Row (Machine)':'Seated Cable Rows',
'Iso-Lateral Row (Machine)':'Leverage Iso Row','Iso-Lateral High Row (Machine)':'Leverage High Row','Chest Press (Machine)':'Machine Bench Press',
'Iso-Lateral Chest Press (Machine)':'Leverage Chest Press','Incline Chest Press (Machine)':'Leverage Incline Chest Press','Hip Thrust (Machine)':'Barbell Hip Thrust',
'Bicep Curl (Cable)':'Standing Biceps Cable Curl','Kettlebell Swing (Russian)':'One-Arm Kettlebell Swings','Kettlebell Swing (American)':'One-Arm Kettlebell Swings',
'Box Jump':'Front Box Jump','Bulgarian Split Squat (Bodyweight)':'Split Squats','Single Leg Romanian Deadlift (Dumbbell)':'Kettlebell One-Legged Deadlift',
}
# Hevy-style names for base exercises (helps search & Hevy CSV import)
ALIAS={
'Barbell Bench Press - Medium Grip':['Bench Press (Barbell)','Flat Bench Press'],'Barbell Squat':['Squat (Barbell)','Back Squat'],
'Barbell Deadlift':['Deadlift (Barbell)','Conventional Deadlift'],'Romanian Deadlift':['Romanian Deadlift (Barbell)','RDL'],
'Bent Over Barbell Row':['Bent Over Row (Barbell)','Barbell Row'],'Barbell Curl':['Bicep Curl (Barbell)'],'Dumbbell Bicep Curl':['Bicep Curl (Dumbbell)'],
'Hammer Curls':['Hammer Curl (Dumbbell)'],'Leg Press':['Leg Press (Machine)'],'Barbell Hip Thrust':['Hip Thrust (Barbell)'],
'Dumbbell Bench Press':['Bench Press (Dumbbell)'],'Barbell Incline Bench Press - Medium Grip':['Incline Bench Press (Barbell)'],
'Decline Barbell Bench Press':['Decline Bench Press (Barbell)'],'Close-Grip Barbell Bench Press':['Close Grip Bench Press (Barbell)'],
'Smith Machine Bench Press':['Bench Press (Smith Machine)'],'Smith Machine Squat':['Squat (Smith Machine)'],'Front Barbell Squat':['Front Squat (Barbell)'],
'Goblet Squat':['Goblet Squat (Dumbbell)','Goblet Squat (Kettlebell)'],'Seated Cable Rows':['Seated Cable Row - V Grip (Cable)','Seated Row (Cable)'],
'One-Arm Dumbbell Row':['Dumbbell Row','Single Arm Dumbbell Row'],'Plank':['Plank Hold'],'Hanging Leg Raise':['Leg Raise Parallel Bars'],
'Dumbbell Flyes':['Chest Fly (Dumbbell)'],'Cable Crossover':['Cable Fly Crossovers','Cable Fly'],'Sumo Deadlift':['Sumo Deadlift (Barbell)'],
'Trap Bar Deadlift':['Trap Bar Deadlift'],'Barbell Lunge':['Lunge (Barbell)'],'Dumbbell Lunges':['Lunge (Dumbbell)'],'Concentration Curls':['Concentration Curl'],
'Preacher Curl':['Preacher Curl (Barbell)'],'EZ-Bar Curl':['EZ Bar Biceps Curl'],'Lying Triceps Press':['Skullcrusher (Barbell)'],
'Tricep Dumbbell Kickback':['Triceps Kickback (Dumbbell)'],'Seated Dumbbell Press':['Shoulder Press (Dumbbell)'],'Standing Military Press':['Overhead Press (Barbell)','OHP','Military Press'],
'Side Lateral Raise':['Lateral Raise'],'Rowing, Stationary':['Rowing Machine','Erg'],'Running, Treadmill':['Treadmill','Running'],
'Russian Twist':['Russian Twist (Bodyweight)'],'Burpees':['Burpee'],'Dumbbell Step Ups':['Step Up'],'Good Morning':['Good Morning (Barbell)'],
'Hack Squat':['Hack Squat (Machine)'],'Seated Calf Raise':['Seated Calf Raise'],'Barbell Shrug':['Shrug (Barbell)'],'Dumbbell Shrug':['Shrug (Dumbbell)'],
'Face Pull':['Face Pull'],'Pullups':['Pull Up'],'Chin-Up':['Chin Up'],'Stiff-Legged Barbell Deadlift':['Straight Leg Deadlift'],
}
POP=set('''Barbell Bench Press - Medium Grip|Barbell Squat|Barbell Deadlift|Romanian Deadlift|Bent Over Barbell Row|Standing Overhead Press (Barbell)|Pull Up|Chin Up|
Lat Pulldown (Cable)|Seated Cable Rows|Seated Row (Machine)|Leg Press|Leg Extension (Machine)|Seated Leg Curl (Machine)|Lying Leg Curl (Machine)|Barbell Hip Thrust|
Dumbbell Bench Press|Incline Bench Press (Dumbbell)|Barbell Incline Bench Press - Medium Grip|Seated Overhead Press (Dumbbell)|Lateral Raise (Dumbbell)|Lateral Raise (Cable)|
Face Pull (Cable)|Triceps Pushdown (Rope)|Barbell Curl|Dumbbell Bicep Curl|Hammer Curls|Chest Press (Machine)|Shoulder Press (Machine)|Pec Deck (Machine)|
Plank|Hanging Leg Raise|Cable Crunch|Standing Calf Raise (Machine)|Seated Calf Raise (Machine)|Bulgarian Split Squat (Dumbbell)|Walking Lunge (Dumbbell)|Goblet Squat|
Push Up|Chest Dip|Triceps Dip|One-Arm Dumbbell Row|Front Barbell Squat|Hack Squat (Machine)|Smith Machine Squat|Smith Machine Bench Press|Cable Crossover|
Overhead Triceps Extension (Cable)|Skull Crusher (EZ Bar)|Preacher Curl (Machine)|Rear Delt Fly (Machine)|Hip Abduction (Machine)|Hip Adduction (Machine)|
Running|Cycling|Rowing Machine|Walking|Kettlebell Swing (Russian)|Farmers Walk|Shrug (Dumbbell)|Trap Bar Deadlift|Sumo Deadlift|T-Bar Row|Chest Supported Row (Dumbbell)'''.replace('\n','').split('|'))
byname={x['name']:x for x in out}
for s,b in IMG.items():
    if s in byname and b in byname and not byname[s]['images']: byname[s]['images']=byname[b]['images']
    elif s not in byname or b not in byname: print('IMG miss',s,b)
for b,al in ALIAS.items():
    if b in byname: byname[b]['aliases']=[a for a in al if a.lower()!=b.lower() and a.lower() not in seen]
    else: print('ALIAS miss',b)
for n in POP:
    if n in byname: byname[n]['pop']=1
    else: print('POP miss',n)
json.dump(out,open(OUT+'/exercises.json','w'),separators=(',',':'))
print('with images',sum(1 for x in out if x['images']),'/',len(out))
