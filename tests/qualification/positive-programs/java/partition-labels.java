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
String s=str(d.get("s"));Map<Character,Integer> last=new HashMap<>();for(int i=0;i<s.length();i++)last.put(s.charAt(i),i);List<Object> out=new ArrayList<>();int end=0,start=0;for(int i=0;i<s.length();i++){end=Math.max(end,last.get(s.charAt(i)));if(i==end){out.add(end-start+1);start=i+1;}}return out;
    }
}
