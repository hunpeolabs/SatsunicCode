import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
if(str(d.get("mode")).equals("encode")){StringBuilder b=new StringBuilder();for(Object o:list(d.get("data"))){String s=str(o);b.append(s.length()).append(":").append(s);}return b.toString();}String s=str(d.get("data"));List<String>out=new ArrayList<>();int pos=0,total=0;while(pos<s.length()){int start=pos;long n=0;while(pos<s.length()&&s.charAt(pos)>='0'&&s.charAt(pos)<='9'){n=n*10+s.charAt(pos++)-'0';if(n>800)return null;}if(pos==start||(pos-start>1&&s.charAt(start)=='0')||pos>=s.length()||s.charAt(pos++)!=':'||pos+n>s.length())return null;out.add(s.substring(pos,pos+(int)n));pos+=(int)n;total+=n;if(out.size()>20||total>800)return null;}return out;
    }
}
