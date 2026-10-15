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
String s=str(d.get("pattern"));List<Object>a=list(d.get("words"));if(s.length()!=a.size())return false;Map<Character,String> f=new HashMap<>();Map<String,Character>b=new HashMap<>();for(int i=0;i<s.length();i++){char c=s.charAt(i);String w=str(a.get(i));if(f.containsKey(c)&&!f.get(c).equals(w)||b.containsKey(w)&&b.get(w)!=c)return false;f.put(c,w);b.put(w,c);}return true;
    }
}
