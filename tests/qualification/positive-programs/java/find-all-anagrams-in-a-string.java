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
String s=str(d.get("text")),p=str(d.get("pattern"));int[]need=new int[26];for(char c:p.toCharArray())need[c-'a']++;int missing=p.length();List<Integer>out=new ArrayList<>();for(int r=0;r<s.length();r++){int add=s.charAt(r)-'a';if(need[add]>0)missing--;need[add]--;if(r>=p.length()){int rem=s.charAt(r-p.length())-'a';need[rem]++;if(need[rem]>0)missing++;}if(r>=p.length()-1&&missing==0)out.add(r-p.length()+1);}return out;
    }
}
