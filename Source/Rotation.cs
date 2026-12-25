using System;
using System.Collections.Generic;
using System.IO;
using System.Globalization;

// The named launcher mutex serializes draws and commits. Each month is a separate
// clip, outside the ordinary shuffle. The two pools use the same atomic commit.
sealed class Rotation {
    static readonly string[] names={"intro","xinyuehu","stareye","fluff","bubble","dawn","summer","twins","fantasy","firefly","iuno","camera","map","letter"};
    const int regular=14;
    public static string Archive=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Packages","firefly-harness-main.zip");
    public readonly string FileName,Id;
    public readonly bool IsWeb,IsScan,Upscale,IsInteractive,IsRendered;
    static bool InkIndex(int i){return i>=4 && i<26 && i!=9 && i!=10;}
    static string Film(string media,string key){return Path.Combine(Web(media),"shows",key+".mp4");}
    static bool Own(string media,string key){return Has(Path.Combine(Web(media),"custom",key,"config.json"));}
    public static string WebKey(string media,string key){
        if(key=="demo")return "demo";
        if(key=="firefly"||key=="iuno")return key;
        return Own(media,key)?"own-"+key:Has(Film(media,key))?"film-"+key:key;
    }
    readonly string stateFile,nextState;
    static string Key(int i){return i<regular?names[i]:"cal"+(i-regular+1).ToString("00",CultureInfo.InvariantCulture);}
    static string Web(string media){return Path.Combine(Path.GetDirectoryName(media),"Web");}
    public static string[] NewClips(string media){return SelectClips(media,new int[]{4,9,5,10,6,7,8});}
    public static string[] Festival(string media){return SelectClips(media,new int[]{11,12,13});}
    public static string[] Ink(string media){
        var ids=new List<int>{4,5,6,7,8,11,12,13};
        for(int i=14;i<26;i++)ids.Add(i);
        return SelectClips(media,ids.ToArray());
    }
    public static string[] Calendar(string media){
        int[] ids=new int[12];for(int i=0;i<12;i++)ids[i]=regular+i;
        return SelectClips(media,ids);
    }
    public static string[] SelectClips(string media,int[] ids){
        var items=new List<string>();
        foreach(int i in ids)if(Available(media,i))items.Add(Key(i));
        return items.ToArray();
    }
    static bool Has(string path){var f=new FileInfo(path);return f.Exists&&f.Length>0;}
    public static bool Available(string media,int i){
        if(InkIndex(i) && (Own(media,Key(i)) || Has(Film(media,Key(i))))) {
            return Has(Path.Combine(Web(media),"index.html")) || (!Own(media,Key(i)) && Has(Path.Combine(Path.GetDirectoryName(media),"libmpv-2.dll")));
        }
        var f=PathFor(media,i);
        if(!Has(f))return false;
        if(i==3)return true;
        if(i<3)return Has(Path.Combine(Path.GetDirectoryName(media),"libmpv-2.dll"))&&(i==0||Has(Path.ChangeExtension(f,"wav")));
        if(i==10)return Has(Path.Combine(Path.GetDirectoryName(media),"libmpv-2.dll"));
        var w=Web(media);
        if(!Has(Path.Combine(w,"index.html")))return false;
        if(i==9)return Has(Archive);
        string key=Key(i), voice=Path.Combine(w,"voice",key);
        return Has(Path.Combine(w,"presets.json"))&&Has(voice+".json")&&Has(voice+"-1.ogg")&&Has(voice+"-2.ogg");
    }
    public static string PathFor(string media,int i){
        var w=Web(media);
        if(i>=regular)return Path.Combine(w,"calendar",Key(i)+".png");
        if(i>=11)return Path.Combine(w,"asset","festival",Key(i)+".png");
        if(i==9)return Path.Combine(w,"dawn.wav");
        if(i==10)return Path.Combine(w,"dsh-iuno","gacha-short.mp4");
        if(i>=4)return Path.Combine(w,"asset","dania-"+names[i]+".webp");
        return i==3?Path.Combine(Path.GetDirectoryName(media),"FlyingFluff","Application","FlyingFluff.exe"):Path.Combine(media,names[i]+".mp4");
    }
    public Rotation(string media,string state,string probe=null):this(media,state,probe,DateTime.Now){}
    internal Rotation(string media,string state,string probe,DateTime day){
        stateFile=probe==null?state:null;
        if(probe=="demo"){Id="demo";IsWeb=true;return;}
        int last=-1,used=0,stamp=0,previous=-1;
        if(stateFile!=null && File.Exists(stateFile)){
            var pair=File.ReadAllText(stateFile).Trim().Split(',');
            int i,m;
            if(pair.Length==5 && (pair[2]=="seasons1"||pair[2]=="samples")&&int.TryParse(pair[0],out i)&&i>=-1&&i<26&&int.TryParse(pair[1],out m)&&m>=0&&m<(1<<26)){
                last=i;used=m;
                if(!int.TryParse(pair[3],out stamp))stamp=0;
                if(!int.TryParse(pair[4],out previous))previous=-1;
            }else if(pair.Length==3&&int.TryParse(pair[0],out i)&&i>=0&&i<11&&int.TryParse(pair[1],out m)&&m>0&&m<2048&&(m&(1<<i))!=0){
                if(pair[2]=="v11"){last=i;used=m;}
                else if((pair[2]=="local7"||pair[2]=="four")&&i<4){last=i;used=m&15;}
            }
        }
        int available=0;
        for(int i=0;i<regular;i++)if(Available(media,i))available|=1<<i;
        // With only the three packaged films available, all three are an introductory shuffle.
        // As soon as the user adds their own material, restore normal month-aware selection.
        bool samples=available==(1<<4)&&Has(Film(media,"bubble"))&&Has(Film(media,"cal02"))&&Has(Film(media,"cal11"))
            && !Own(media,"bubble") && !Own(media,"cal02") && !Own(media,"cal11") && Calendar(media).Length==2;
        if(samples)available|=(1<<15)|(1<<24);
        else if(last>=regular){last=-1;used=0;}
        int month=regular+day.Month-1;
        int slot=(day.Year*100+day.Month)*10+(day.Day<=10?1:day.Day<=20?2:3);
        int selected=-1;
        if(probe!=null){
            for(int i=0;i<regular+12;i++)if(Key(i)==probe){selected=i;break;}
            if(selected<0||!Available(media,selected))throw new ArgumentException("Unavailable preview "+probe);
        }else if(!samples&&stamp!=slot&&previous!=month&&Available(media,month)){
            selected=month;stamp=slot;previous=month;
        }else{
            if(available==0){
                throw new FileNotFoundException("No ordinary opening available");
            }
            int avoid=last<0?0:1<<last;
            int pool=available&~used&~avoid;
            if(pool==0){
                used=0;pool=available&~avoid;
                if(pool==0)pool=available;
            }
            var choices=new List<int>();
            for(int i=0;i<26;i++)if((pool&(1<<i))!=0)choices.Add(i);
            selected=choices[new Random(Guid.NewGuid().GetHashCode()).Next(choices.Count)];
            last=selected;used|=1<<selected;previous=selected;
        }
        Id=Key(selected);
        IsRendered=InkIndex(selected)&&!Own(media,Id)&&Has(Film(media,Id));
        IsWeb=selected>=4&&selected!=10&&(!IsRendered||!Has(Path.Combine(Path.GetDirectoryName(media),"libmpv-2.dll")));
        IsScan=selected==0;Upscale=IsScan;IsInteractive=selected==3;
        FileName=IsRendered?Film(media,Id):PathFor(media,selected);
        nextState=last+","+used+","+(samples?"samples":"seasons1")+","+stamp+","+previous;
    }
    public void MarkShown(){
        if(stateFile==null)return;
        Directory.CreateDirectory(Path.GetDirectoryName(stateFile));
        string pending=stateFile+".tmp";
        File.WriteAllText(pending,nextState);
        if(File.Exists(stateFile))File.Replace(pending,stateFile,null);
        else File.Move(pending,stateFile);
    }
}
