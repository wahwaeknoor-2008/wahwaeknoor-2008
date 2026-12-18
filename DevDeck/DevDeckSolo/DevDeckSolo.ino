// DevDeck 0.1 | classic ESP32, 128x64 I2C OLED, Mac USB serial
// Choose ESP32 Dev Module for a generic classic ESP32 development board.
// All-in-one version. Only Arduino's built-in Wire library is needed.
// OLED 1: GND to GND, VDD to 3V3, SCK to 22, SDA to 21.
// OLED 2 is optional. SCK to 26 and SDA to 25.
// Open Serial Monitor at 115200 with Newline and send this example for a 5-second test:
// DD1,26,64,14,32,3891,184
#include <Arduino.h>
#include <Wire.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

constexpr bool SH1106_FIRST  = false; // Set true only for an SH1106 display.
constexpr bool SH1106_SECOND = false;
constexpr int BUTTON_PIN = 27;      // Optional normally open button to GND.

// 5 by 7 pixel type. Each column is stored bottom bit first.
static const uint8_t digitsDD[][5] = {
 {62,81,73,69,62},{0,66,127,64,0},{98,81,73,73,70},{34,65,73,73,54},
 {24,20,18,127,16},{39,69,69,69,57},{62,73,73,73,48},{1,113,9,5,3},
 {54,73,73,73,54},{6,73,73,73,62}
};
static const uint8_t lettersDD[][5] = {
 {126,9,9,9,126},{127,73,73,73,54},{62,65,65,65,34},{127,65,65,34,28},
 {127,73,73,73,65},{127,9,9,9,1},{62,65,73,73,122},{127,8,8,8,127},
 {0,65,127,65,0},{32,64,65,63,1},{127,8,20,34,65},{127,64,64,64,64},
 {127,2,12,2,127},{127,4,8,16,127},{62,65,65,65,62},{127,9,9,9,6},
 {62,65,81,33,94},{127,9,25,41,70},{38,73,73,73,50},{1,1,127,1,1},
 {63,64,64,64,63},{31,32,64,32,31},{127,32,24,32,127},{99,20,8,20,99},
 {3,4,120,4,3},{97,81,73,69,67}
};

struct Sample {
  unsigned cpu, ram, hour, minute, rx, tx;
  bool readLine(const char *p) {
    // DD1,cpu,ram,hour,minute,KiB_received_per_s,KiB_sent_per_s
    if (strncmp(p,"DD1,",4)) return false;
    p+=4;
    const unsigned limits[] = {100,100,23,59,9999999,9999999};
    unsigned v[6]={};
    for (int i=0;i<6;i++) {
      if (*p<'0' || *p>'9') return false;
      while (*p>='0' && *p<='9') {
        v[i]=v[i]*10+(*p++ - '0');
        if (v[i]>limits[i]) return false;
      }
      if (i<5 && *p++!=',') return false;
    }
    if (*p) return false;
    cpu=v[0]; ram=v[1]; hour=v[2]; minute=v[3]; rx=v[4]; tx=v[5];
    return true;
  }
};

class Screen {
 public:
  uint8_t data[1024]={};
  void clear(){memset(data,0,sizeof(data));}
  void pixel(int x,int y){
    if ((unsigned)x<128 && (unsigned)y<64) data[x+128*(y/8)] |= 1u<<(y%8);
  }
  void block(int x,int y,int w,int h){
    for(int i=0;i<w;i++) for(int j=0;j<h;j++) pixel(x+i,y+j);
  }
  void text(int x,int y,const char *s,int scale=1){
    static const uint8_t colon[]={0,0,36,0,0}, pc[]={67,35,16,100,98}, dot[]={0,0,64,0,0};
    while (*s){
      char c=*s++;
      const uint8_t *g=nullptr;
      if (c>='A' && c<='Z') g=lettersDD[c-'A'];
      if (c>='0' && c<='9') g=digitsDD[c-'0'];
      if(c==':') g=colon;
      if(c=='%') g=pc;
      if(c=='.') g=dot;
      if(g) for(int i=0;i<5;i++) for(int j=0;j<7;j++)
        if(g[i]&(1<<j)) block(x+i*scale,y+j*scale,scale,scale);
      x+=6*scale;
    }
  }
  void center(int y,const char *s,int scale=1){
    text((128-(int(strlen(s))*6-1)*scale)/2,y,s,scale);
  }
  void ready(int panel){
    clear();
    // Border doubles as an alignment aid for the printable bezel.
    block(0,0,128,1); block(0,63,128,1); block(0,0,1,64); block(127,0,1,64);
    center(7,"DEVDECK",2);
    center(30,panel==1?"OLED 1 OK":"OLED 2 OK");
    center(47,"WAITING FOR MAC");
  }
  void meter(int y, const char *name, unsigned percent){
    text(3,y+4,name);
    char value[10]; snprintf(value,sizeof value,"%u%%",percent);
    text(127-12*int(strlen(value)),y,value,2);
    for(int n=0;n<25;n++) block(3+5*n,y+17,3,(unsigned)n<(percent+2)/4?3:1);
  }
  void rate(int y, const char *name,unsigned kib){
    text(3,y+4,name);
    char s[16];
    if(kib<1024) snprintf(s,sizeof s,"%u",kib);
    else snprintf(s,sizeof s,"%u.%u",kib/1024,(kib%1024)*10/1024);
    text(98-12*int(strlen(s)),y,s,2);
    // Mixed-case units are explained in the printed guide.
    text(105,y+5,kib<1024?"K":"M");
  }
  void live(const Sample& sample,bool network){
    clear();
    text(3,2,network?"TRAFFIC":"DEVDECK");
    char time[16]; snprintf(time,sizeof time,"%02u:%02u",sample.hour,sample.minute);
    text(96,2,time);
    block(3,12,122,1);
    if(network){
      rate(20,"IN",sample.rx); rate(43,"OUT",sample.tx);
    } else {
      meter(17,"CPU",sample.cpu); meter(41,"RAM",sample.ram);
    }
  }
};


// One panel per I2C bus. A second panel can use the same 7-bit address.
class Oled {
  TwoWire &bus;
  bool sh;
  bool send(uint8_t mode,const uint8_t *bytes,size_t count){
    bus.beginTransmission(address);
    bus.write(mode);
    bus.write(bytes,count);
    return bus.endTransmission()==0;
  }
 public:
  uint8_t address=0;
  Oled(TwoWire &wire,bool sh1106):bus(wire),sh(sh1106){}
  void begin(int sda,int sck){
    if(!bus.begin(sda,sck,100000)) return;
    for(uint8_t candidate=0x3C;candidate<=0x3D;candidate++){
      bus.beginTransmission(candidate);
      if(bus.endTransmission()==0){address=candidate;break;}
    }
    if(!address) return;
    const uint8_t common[]={0xAE,0xD5,0x80,0xA8,63,0xD3,0,0x40,0xA1,0xC8,
                            0xDA,0x12,0x81,0x68,0xD9,0xF1,0xDB,0x40,0xA4,0xA6};
    const uint8_t ssd1306[]={0x8D,0x14,0x20,0x02,0xAF}; // Charge pump, page mode, on.
    const uint8_t sh1106[]={0xAD,0x8B,0xAF};
    if(!send(0,common,sizeof common) ||
       !(sh ? send(0,sh1106,sizeof sh1106):send(0,ssd1306,sizeof ssd1306))) address=0;
  }
  void draw(const Screen& screen){
    if(!address) return;
    for(int page=0;page<8;page++){
      const uint8_t pos[]={uint8_t(0xB0|page), uint8_t(sh?2:0), 0x10};
      if(!send(0,pos,sizeof pos)){address=0; return;}
      for(int col=0;col<128;col+=16)
        if(!send(0x40,screen.data+128*page+col,16)){address=0; return;}
    }
  }
};



Oled primary(Wire,SH1106_FIRST), secondary(Wire1,SH1106_SECOND);
Screen screen;
Sample sample={};
bool live=false, swapped=false, redraw=true;
uint32_t lastSample=0, lastHello=0;
bool rawButton=HIGH, stableButton=HIGH;
uint32_t changedAt=0;

void announce(){
  Serial.printf("DEVDECK/1 P1=0x%02X P2=0x%02X\n",unsigned(primary.address),unsigned(secondary.address));
  lastHello=millis();
}
void setup(){
  Serial.begin(115200);
  pinMode(BUTTON_PIN,INPUT_PULLUP);
  delay(250);
  primary.begin(21,22);   // SDA, SCK
  secondary.begin(25,26); // SDA, SCK (optional second OLED)
  announce();
}

void readSerial(){
  static char line[64];
  static size_t used=0;
  static bool reject=false;
  while(Serial.available()){
    int c=Serial.read();
    if(c=='\r') continue;
    if(c=='\n'){
      line[used]=0;
      if(!reject && sample.readLine(line)){
        lastSample=millis();
        live=true; redraw=true;
      }
      used=0; reject=false;
    } else if(c>=32 && c<=126 && used<sizeof(line)-1){
      line[used++]=char(c);
    } else reject=true;
  }
}

void loop(){
  readSerial();
  const uint32_t now=millis();
  if(now-lastHello>=2000) announce();
  if(live && now-lastSample>5000){live=false; redraw=true;}
  const bool reading=digitalRead(BUTTON_PIN);
  if(reading!=rawButton){rawButton=reading;changedAt=now;}
  if(now-changedAt>=25 && stableButton!=rawButton){
    stableButton=rawButton;
    if(!stableButton && live){swapped=!swapped; redraw=true;}
  }
  if(redraw){
    redraw=false;
    if(primary.address){
      if(live) screen.live(sample,swapped); else screen.ready(1);
      primary.draw(screen);
    }
    if(secondary.address){
      if(live) screen.live(sample,!swapped); else screen.ready(2);
      secondary.draw(screen);
    }
  }
  delay(2);
}
