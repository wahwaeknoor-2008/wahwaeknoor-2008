// DevDeck v0.1 | All dimensions in mm. Change part, press F6 and export STL.
// "assembly" is a preview of the two printed parts. Print each separately.
part="assembly";  // [test,face,base,assembly]
window_w=23.6;
window_h=13.6;
display_pitch=40;
plate_thickness=2.0;
slot_clearance=0.5; // Total gap in the base slot. Try +0.2 for a tight fit.
tilt=15;           // Degrees behind vertical
plate_w=display_pitch+44;
plate_h=47;
center_y=27;
$fn=60;
module rounded(w,h,r) {
    hull() for (x=[-1,1],y=[-1,1])
        translate([x*(w/2-r),y*(h/2-r)]) circle(r=r);
}
module window(){
    rounded(window_w,window_h,0.9);
}
module test(){
    linear_extrude(plate_thickness)
        difference(){rounded(36,32,3);window();}
}
module panel(){
    linear_extrude(plate_thickness) difference() {
        translate([0,plate_h/2]) rounded(plate_w,plate_h,3.2);
        for (x=[-1,1]) translate([x*display_pitch/2,center_y]) window();
        // Two diagonal through-slots in the centre mark the face of the deck.
        for(x=[-1,1]) translate([x*1.8,center_y]) rotate(-20) rounded(1.6,7,0.76);
    }
}
module base(){
    difference(){
        linear_extrude(10) rounded(plate_w+10,42,5);
        translate([0,-7,3]) rotate([-tilt,0,0]) translate([0,0,6])
          cube([plate_w+1.2,plate_thickness+slot_clearance,12],center=true);
    }
}
if (part=="test") test();
if (part=="face") panel();
if (part=="base") base();
if (part=="assembly"){
    color("#20354d")base();
    color("#38b89b")translate([0,-7,3])rotate([90-tilt,0,0])
        translate([0,0,-plate_thickness/2])panel();
}
